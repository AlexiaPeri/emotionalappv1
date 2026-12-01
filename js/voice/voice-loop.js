import { cleanTranscript, convertPronouns, isMeaningfulTranscript } from "./pronouns.js";

// The repetition loop, independent of the page:
//
//   listen ──▶ end of turn ──▶ reflect pronouns ──▶ speak ──▶ listen …
//
// It owns one speech recognizer at a time (Deepgram first, then the browser
// fallback if Deepgram fails) and the repetition voice. It knows nothing about
// screens: the page reacts to onStatus / onExchange / onLatency.
//
// A recognizer must provide: prepare(), resume(), pause(), stop(), and may
// provide wake() and setLanguage(lang). It reports through the callbacks it
// receives: onTranscript(text, message, receivedAt), onEagerTranscript(text),
// onTurnResumed(), onStatus(status), onError(error).
//
// Statuses: "connecting" | "listening" | "speaking" | "mic-blocked" | "unavailable".

export class VoiceLoop {
  constructor({
    recognizers,
    voice,
    fallbackSpeak = async () => {},
    stopFallbackSpeech = () => {},
    getLanguage = () => "en",
    onStatus = () => {},
    onExchange = () => {},
    onLatency = () => {},
    onVoiceFallback = () => {},
    onWarning = () => {},
    resumeDelayMs = 50,
    setTimer = (callback, delay) => setTimeout(callback, delay),
    clearTimer = (timer) => clearTimeout(timer),
  }) {
    // Ordered list of { name, isSupported(), create(callbacks, language) }.
    this.recognizers = recognizers;
    this.voice = voice;
    this.fallbackSpeak = fallbackSpeak;
    this.stopFallbackSpeech = stopFallbackSpeech;
    this.getLanguage = getLanguage;
    this.onStatus = onStatus;
    this.onExchange = onExchange;
    this.onLatency = onLatency;
    this.onVoiceFallback = onVoiceFallback;
    this.onWarning = onWarning;
    this.resumeDelayMs = resumeDelayMs;
    this.setTimer = setTimer;
    this.clearTimer = clearTimer;

    this.recognizer = null;
    this.recognizerIndex = this.firstSupportedIndex(0);
    this.active = false;
    this.listening = false;
    this.speaking = false;
    this.resumeTimer = null;
    this.lastFailure = null;
    // Bumped by stop() and suspend(): async work from before is ignored.
    this.generation = 0;
  }

  isSupported() {
    return this.firstSupportedIndex(0) !== -1;
  }

  get isActive() {
    return this.active;
  }

  get isSpeaking() {
    return this.speaking;
  }

  get recognizerName() {
    return this.recognizers[this.recognizerIndex]?.name || null;
  }

  // Opens the microphone and the recognition connection while the opening
  // guidance plays, so the first sentence is not slowed down. Does not listen.
  prepare() {
    const recognizer = this.ensureRecognizer();
    if (!recognizer) return;
    Promise.resolve()
      .then(() => recognizer.prepare())
      .catch((error) => this.handleRecognizerFailure(recognizer, error));
  }

  start() {
    this.active = true;
    this.resumeListening(0);
  }

  // Stops listening and speaking but keeps the recognizer (used while the
  // user rereads the guide). start() picks up again.
  suspend() {
    this.generation += 1;
    this.active = false;
    this.listening = false;
    this.speaking = false;
    this.clearResumeTimer();
    this.voice.cancelPrefetch();
    this.voice.stop();
    this.stopFallbackSpeech();
    this.recognizer?.pause();
  }

  stop() {
    this.suspend();
    const recognizer = this.recognizer;
    this.recognizer = null;
    this.recognizerIndex = this.firstSupportedIndex(0);
    this.lastFailure = null;
    Promise.resolve(recognizer?.stop()).catch(() => {});
  }

  wake() {
    if (this.active) this.recognizer?.wake?.();
  }

  setLanguage(language) {
    this.recognizer?.setLanguage?.(language);
  }

  // Internals

  firstSupportedIndex(from) {
    for (let index = from; index < this.recognizers.length; index += 1) {
      if (this.recognizers[index].isSupported()) return index;
    }
    return -1;
  }

  ensureRecognizer() {
    if (this.recognizer) return this.recognizer;
    while (this.recognizerIndex !== -1) {
      const factory = this.recognizers[this.recognizerIndex];
      try {
        let instance = null;
        const isCurrent = () => instance !== null && instance === this.recognizer;
        instance = factory.create({
          onTranscript: (text, _message, receivedAt) => {
            if (isCurrent()) this.handleTranscript(text, receivedAt);
          },
          onEagerTranscript: (text) => {
            if (isCurrent()) this.handleEagerTranscript(text);
          },
          onTurnResumed: () => {
            if (isCurrent()) this.voice.cancelPrefetch();
          },
          onStatus: (status) => {
            if (isCurrent() && this.active && !this.speaking) this.onStatus(status);
          },
          onError: (error) => {
            if (isCurrent()) this.handleRecognizerError(instance, error);
          },
        }, this.getLanguage());
        this.recognizer = instance;
        return instance;
      } catch (error) {
        this.onWarning(error);
        this.recognizerIndex = this.firstSupportedIndex(this.recognizerIndex + 1);
      }
    }
    return null;
  }

  resumeListening(delay) {
    this.clearResumeTimer();
    this.resumeTimer = this.setTimer(() => {
      this.resumeTimer = null;
      if (!this.active || this.speaking) return;
      const recognizer = this.ensureRecognizer();
      if (!recognizer) {
        this.giveUp();
        return;
      }
      const generation = this.generation;
      this.listening = true;
      Promise.resolve()
        .then(() => recognizer.resume())
        .then(() => {
          if (generation === this.generation && this.listening && recognizer === this.recognizer) {
            this.onStatus("listening");
          }
        })
        .catch((error) => this.handleRecognizerFailure(recognizer, error));
    }, delay);
  }

  clearResumeTimer() {
    if (this.resumeTimer === null) return;
    this.clearTimer(this.resumeTimer);
    this.resumeTimer = null;
  }

  handleRecognizerError(recognizer, error) {
    this.onWarning(error);
    if (error?.fatal) {
      this.handleRecognizerFailure(recognizer, error);
    } else if (error?.name === "NotAllowedError" || error?.name === "SecurityError") {
      this.onStatus("mic-blocked");
    }
  }

  // The current recognizer cannot work: switch to the next one, or give up.
  handleRecognizerFailure(recognizer, error) {
    if (recognizer !== this.recognizer) return;
    this.onWarning(error);
    this.lastFailure = error;
    this.recognizer = null;
    Promise.resolve(recognizer.stop()).catch(() => {});
    this.recognizerIndex = this.firstSupportedIndex(this.recognizerIndex + 1);
    if (this.recognizerIndex === -1) {
      this.giveUp(error);
      return;
    }
    if (this.active && !this.speaking) this.resumeListening(0);
    else if (!this.active) this.prepare();
  }

  giveUp(error = this.lastFailure) {
    const wasActive = this.active;
    this.active = false;
    this.listening = false;
    if (!wasActive) return;
    const micBlocked = error?.name === "NotAllowedError" || error?.name === "SecurityError";
    this.onStatus(micBlocked ? "mic-blocked" : "unavailable");
  }

  handleEagerTranscript(text) {
    if (!this.listening || this.speaking || !this.active) return;
    if (!isMeaningfulTranscript(text)) return;
    this.voice.prefetch(convertPronouns(cleanTranscript(text), this.getLanguage()));
  }

  handleTranscript(text, receivedAt = performance.now()) {
    if (!text || !this.listening || this.speaking || !this.active) return;
    // A lone "um", a cough or silence: keep listening instead of repeating it.
    if (!isMeaningfulTranscript(text)) {
      this.voice.cancelPrefetch();
      return;
    }
    const heard = cleanTranscript(text);
    const reflection = convertPronouns(heard, this.getLanguage());
    this.respond(heard, reflection, receivedAt);
  }

  async respond(heard, reflection, turnEndedAt) {
    const generation = this.generation;
    this.listening = false;
    this.speaking = true;
    this.recognizer?.pause();
    this.onExchange({ heard, reflection });
    this.onStatus("speaking");
    const preparedEarly = this.voice.hasPrefetchFor(reflection);

    try {
      await this.voice.speak(reflection, {
        onFirstAudio: (startedAt) => this.onLatency({ ms: startedAt - turnEndedAt, preparedEarly }),
      });
    } catch (error) {
      if (error?.name !== "AbortError" && generation === this.generation) {
        this.onVoiceFallback(error);
        try {
          await this.fallbackSpeak(reflection);
        } catch (fallbackError) {
          this.onWarning(fallbackError);
        }
      }
    } finally {
      if (generation === this.generation) {
        this.speaking = false;
        if (this.active) this.resumeListening(this.resumeDelayMs);
      }
    }
  }
}
