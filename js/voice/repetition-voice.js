"use strict";

// The voice that repeats the user's sentence (Gemini streaming TTS).
//
// Responsibilities:
// - stream 24 kHz PCM from /api/tts and play it gaplessly with Web Audio;
// - prepare a repetition early (prefetch) so it can start the moment the
//   end of the turn is confirmed;
// - cache recent repetitions (people often repeat the same sentence);
// - give up quickly (timeouts) so the caller can fall back to another voice.
//
// It knows nothing about the UI or the session: app.js decides when to speak.

const PCM_SAMPLE_RATE = 24000;
const MAX_CACHE_ENTRIES = 20;
// If no audio has arrived after this delay, speak() rejects with a TimeoutError.
const FIRST_AUDIO_TIMEOUT_MS = 3000;
// If audio stops arriving mid-sentence for this long, the sentence is cut short.
const STALL_TIMEOUT_MS = 2500;
const FIRST_CHUNK_LEAD_SECONDS = 0.02;
const NEXT_CHUNK_LEAD_SECONDS = 0.012;

export const VOICE_STYLES = ["reflective", "grounded", "neutral"];

function pcmToAudioBuffer(context, bytes) {
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const audioBuffer = context.createBuffer(1, sampleCount, PCM_SAMPLE_RATE);
  const channel = audioBuffer.getChannelData(0);
  const view = new DataView(bytes.buffer, bytes.byteOffset, sampleCount * 2);
  for (let index = 0; index < sampleCount; index += 1) {
    channel[index] = view.getInt16(index * 2, true) / 32768;
  }
  return audioBuffer;
}

function concatChunks(chunks, totalBytes) {
  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return combined;
}

// A sentence ending without punctuation tends to be read with a hanging,
// unfinished intonation. Deepgram usually punctuates; this is a safety net.
export function prepareTextForSpeech(text) {
  const spoken = String(text ?? "").replace(/\s+/g, " ").trim();
  if (!spoken) return "";
  return /[.!?…]["')\]]*$/.test(spoken) ? spoken : `${spoken}.`;
}

export class RepetitionVoice {
  constructor({
    getAudioContext,
    getVoice,
    getLanguage,
    model,
    style = "reflective",
    endpoint = "./api/tts",
  }) {
    this.getAudioContext = getAudioContext;
    this.getVoice = getVoice;
    this.getLanguage = getLanguage;
    this.model = model;
    this.style = style;
    this.endpoint = endpoint;
    this.cache = new Map();
    this.prefetched = null;
    this.activeSources = new Set();
    this.activeStream = null;
    this.activePlaybackFinish = null;
  }

  cacheKey(text) {
    return [this.model, this.style, this.getVoice(), this.getLanguage(), text.toLocaleLowerCase()].join("|");
  }

  // Wakes the serverless function up before the first sentence (no TTS is generated).
  warmUp() {
    fetch(this.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ warmup: true }),
      keepalive: true,
    }).catch(() => {});
  }

  // Starts generating `text` in the background, to be played by speak().
  prefetch(text) {
    const spokenText = prepareTextForSpeech(text);
    if (!spokenText) return;
    const key = this.cacheKey(spokenText);
    if (this.prefetched?.key === key) return;
    this.cancelPrefetch();
    if (this.cache.has(key)) return;
    this.prefetched = this.startStream(spokenText, key);
  }

  cancelPrefetch() {
    this.prefetched?.controller.abort();
    this.prefetched = null;
  }

  hasPrefetchFor(text) {
    const prefetched = this.prefetched;
    return Boolean(prefetched && !prefetched.error && prefetched.key === this.cacheKey(prepareTextForSpeech(text)));
  }

  // Plays `text`. Resolves true when it finished, false when interrupted by
  // stop(). Rejects when the voice could not be produced (caller falls back).
  async speak(text, { onFirstAudio = null } = {}) {
    this.stop();
    const context = this.getAudioContext();
    if (!context) throw new Error("Web Audio is unavailable.");
    const spokenText = prepareTextForSpeech(text);
    if (!spokenText) return true;
    const key = this.cacheKey(spokenText);

    const prefetched = this.prefetched;
    this.prefetched = null;
    const usablePrefetch = prefetched && prefetched.key === key && !(prefetched.done && prefetched.error);
    if (prefetched && !usablePrefetch) prefetched.controller.abort();

    const cachedPcm = this.cache.get(key);
    if (cachedPcm) {
      if (usablePrefetch && !prefetched.done) prefetched.controller.abort();
      return this.play(context, { chunks: [cachedPcm], done: true, error: null, controller: null }, onFirstAudio);
    }
    const stream = usablePrefetch ? prefetched : this.startStream(spokenText, key);
    return this.play(context, stream, onFirstAudio);
  }

  stop() {
    this.activeStream?.controller?.abort();
    this.activeStream = null;
    for (const source of this.activeSources) {
      try {
        source.stop();
      } catch {
        // Already stopped.
      }
    }
    this.activeSources.clear();
    const finish = this.activePlaybackFinish;
    this.activePlaybackFinish = null;
    finish?.(false);
  }

  remember(key, chunks, totalBytes) {
    if (!totalBytes) return;
    if (this.cache.size >= MAX_CACHE_ENTRIES) this.cache.delete(this.cache.keys().next().value);
    this.cache.set(key, concatChunks(chunks, totalBytes));
  }

  // Fetches audio into a stream object. Chunks accumulate whether or not
  // anything is playing yet; `listener` is notified of each change.
  startStream(spokenText, key) {
    const stream = {
      key,
      controller: new AbortController(),
      chunks: [],
      totalBytes: 0,
      done: false,
      error: null,
      timedOut: "",
      listener: null,
    };
    let watchdog = null;
    const armWatchdog = (delay, reason) => {
      clearTimeout(watchdog);
      watchdog = setTimeout(() => {
        stream.timedOut = reason;
        stream.controller.abort();
      }, delay);
    };
    armWatchdog(FIRST_AUDIO_TIMEOUT_MS, "did not start in time");

    (async () => {
      const response = await fetch(this.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: spokenText,
          model: this.model,
          voice: this.getVoice(),
          style: this.style,
          stream: true,
        }),
        signal: stream.controller.signal,
      });
      if (!response.ok) {
        const details = await response.json().catch(() => ({}));
        throw new Error(details.error || `Voice service returned ${response.status}.`);
      }
      if (!response.body) throw new Error("Voice service returned no audio stream.");

      const reader = response.body.getReader();
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (!value?.byteLength) continue;
        stream.chunks.push(Uint8Array.from(value));
        stream.totalBytes += value.byteLength;
        armWatchdog(STALL_TIMEOUT_MS, "stalled");
        stream.listener?.();
      }
      if (!stream.totalBytes) throw new Error("Voice service returned no audio.");
      this.remember(key, stream.chunks, stream.totalBytes);
    })()
      .catch((error) => {
        if (stream.timedOut) {
          stream.error = new Error(`Repetition voice ${stream.timedOut}.`);
          stream.error.name = "TimeoutError";
        } else {
          stream.error = error;
        }
      })
      .finally(() => {
        clearTimeout(watchdog);
        stream.done = true;
        stream.listener?.();
      });

    return stream;
  }

  play(context, stream, onFirstAudio) {
    return new Promise((resolve, reject) => {
      let settled = false;
      let consumed = 0;
      let pendingByte = null;
      let activeCount = 0;
      let nextStartTime = 0;

      const release = () => {
        stream.listener = null;
        if (this.activePlaybackFinish === finish) this.activePlaybackFinish = null;
        if (this.activeStream === stream) this.activeStream = null;
      };
      const finish = (completed) => {
        if (settled) return;
        settled = true;
        release();
        resolve(completed);
      };
      const fail = (error) => {
        if (settled) return;
        settled = true;
        release();
        reject(error);
      };

      const schedule = (chunk) => {
        let bytes = chunk;
        // PCM samples are 2 bytes; a network chunk can split one in half.
        if (pendingByte !== null) {
          const joined = new Uint8Array(chunk.byteLength + 1);
          joined[0] = pendingByte;
          joined.set(chunk, 1);
          bytes = joined;
          pendingByte = null;
        }
        if (bytes.byteLength % 2 === 1) {
          pendingByte = bytes[bytes.byteLength - 1];
          bytes = bytes.subarray(0, bytes.byteLength - 1);
        }
        if (!bytes.byteLength) return;

        const audioBuffer = pcmToAudioBuffer(context, bytes);
        const source = context.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(context.destination);
        const isFirst = nextStartTime === 0;
        const lead = isFirst ? FIRST_CHUNK_LEAD_SECONDS : NEXT_CHUNK_LEAD_SECONDS;
        const startAt = Math.max(nextStartTime, context.currentTime + lead);
        nextStartTime = startAt + audioBuffer.duration;
        activeCount += 1;
        this.activeSources.add(source);
        source.onended = () => {
          this.activeSources.delete(source);
          activeCount -= 1;
          pump();
        };
        source.start(startAt);
        if (isFirst && onFirstAudio) {
          onFirstAudio(performance.now() + Math.max(0, startAt - context.currentTime) * 1000);
        }
      };

      const pump = () => {
        if (settled) return;
        while (consumed < stream.chunks.length) schedule(stream.chunks[consumed++]);
        if (!stream.done) return;
        if (stream.error && nextStartTime === 0) {
          if (stream.error.name === "AbortError") finish(false);
          else fail(stream.error);
          return;
        }
        if (activeCount === 0) finish(true);
      };

      this.activePlaybackFinish = finish;
      this.activeStream = stream;
      stream.listener = pump;
      pump();
    });
  }
}
