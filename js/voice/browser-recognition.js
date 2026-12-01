import { speechLocale } from "../core/i18n.js";

// Fallback speech recognition: the browser's Web Speech API (Chrome mostly).
// It is less reliable than Deepgram and only used when Deepgram is
// unavailable. It exposes the same interface as DeepgramRecognition so the
// VoiceLoop can swap one for the other:
//   prepare(), resume(), pause(), stop(), wake(), setLanguage(lang)
// and calls onTranscript(text, null, receivedAt) once per finished sentence.

// The engine only reports a final result at the end of a sentence; these
// timers finalize a pending interim result when it goes quiet.
const INTERIM_FINALIZE_MS = 1400;
const SPEECH_END_FINALIZE_MS = 80;
// Chrome sometimes stops delivering results without ending: restart it.
const WATCHDOG_MS = 12000;
const EMOTION_BIAS_TERMS = [
  "overwhelmed", "anxious", "angry", "frustrated", "exhausted", "scared", "stressed",
  "ashamed", "disappointed", "powerless", "panicked", "furious", "lonely", "numb",
];

function getSpeechRecognition() {
  return globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition || null;
}

export class BrowserRecognition {
  static isSupported() {
    return Boolean(getSpeechRecognition());
  }

  constructor({
    language = "en",
    onTranscript = () => {},
    onStatus = () => {},
    onError = () => {},
  } = {}) {
    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition) throw new Error("Speech recognition is not available in this browser.");

    this.onTranscript = onTranscript;
    this.onStatus = onStatus;
    this.onError = onError;
    this.listening = false;
    this.cycleId = 0;
    this.handledCycleId = -1;
    this.interimText = "";
    this.interimTimer = null;
    this.restartTimer = null;
    this.watchdogTimer = null;
    this.recoveryRequested = false;
    this.biasEnabled = true;

    this.recognition = new SpeechRecognition();
    this.recognition.continuous = false;
    this.recognition.interimResults = true;
    this.recognition.maxAlternatives = 5;
    this.setLanguage(language);
    this.attachHandlers();
  }

  setLanguage(language) {
    this.language = language;
    this.recognition.lang = speechLocale(language);
    this.applyBias();
  }

  async prepare() {
    // Nothing to warm up: the browser opens the microphone on start().
  }

  async resume() {
    this.listening = true;
    this.start();
  }

  pause() {
    this.listening = false;
    this.recoveryRequested = false;
    this.clearInterim();
    this.clearWatchdog();
    clearTimeout(this.restartTimer);
    this.restartTimer = null;
    try {
      this.recognition.abort();
    } catch {
      // Already stopped.
    }
  }

  async stop() {
    this.pause();
    const recognition = this.recognition;
    recognition.onstart = null;
    recognition.onaudiostart = null;
    recognition.onspeechstart = null;
    recognition.onspeechend = null;
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.onend = null;
  }

  wake() {
    if (this.listening) this.scheduleRestart(60);
  }

  // Internals

  start() {
    if (!this.listening) return;
    clearTimeout(this.restartTimer);
    this.restartTimer = null;
    this.clearInterim();
    this.clearWatchdog();
    try {
      this.cycleId += 1;
      this.recognition.start();
      this.onStatus("listening");
    } catch {
      this.scheduleRestart(220);
    }
  }

  scheduleRestart(delay) {
    if (!this.listening) return;
    clearTimeout(this.restartTimer);
    this.restartTimer = setTimeout(() => {
      this.restartTimer = null;
      this.start();
    }, delay);
  }

  // Reports at most one sentence per recognition cycle.
  emit(text) {
    if (!this.listening || !text || this.handledCycleId === this.cycleId) return;
    this.handledCycleId = this.cycleId;
    this.clearInterim();
    this.onTranscript(text, null, performance.now());
  }

  clearInterim() {
    clearTimeout(this.interimTimer);
    this.interimTimer = null;
    this.interimText = "";
  }

  scheduleInterimFinalization(delay) {
    clearTimeout(this.interimTimer);
    this.interimTimer = setTimeout(() => {
      this.interimTimer = null;
      if (!this.interimText || this.handledCycleId === this.cycleId) return;
      try {
        // stop() makes the engine deliver what it heard, then onend runs.
        this.recognition.stop();
      } catch {
        this.emit(this.interimText);
      }
    }, delay);
  }

  clearWatchdog() {
    clearTimeout(this.watchdogTimer);
    this.watchdogTimer = null;
  }

  armWatchdog() {
    this.clearWatchdog();
    if (!this.listening) return;
    this.watchdogTimer = setTimeout(() => {
      this.watchdogTimer = null;
      if (!this.listening) return;
      this.recoveryRequested = true;
      try {
        this.recognition.abort();
      } catch {
        // The engine may already have ended; the restart below recovers it.
      }
      this.scheduleRestart(160);
    }, WATCHDOG_MS);
  }

  applyBias() {
    if (!this.biasEnabled) return;
    const SpeechRecognitionPhrase = globalThis.SpeechRecognitionPhrase || globalThis.webkitSpeechRecognitionPhrase;
    if (!("phrases" in this.recognition) || !SpeechRecognitionPhrase) return;
    try {
      this.recognition.phrases = this.language === "en"
        ? EMOTION_BIAS_TERMS.map((phrase) => new SpeechRecognitionPhrase(phrase, 3.0))
        : [];
    } catch {
      this.biasEnabled = false;
    }
  }

  attachHandlers() {
    const recognition = this.recognition;

    recognition.onstart = () => {
      this.recoveryRequested = false;
      this.armWatchdog();
    };
    recognition.onaudiostart = () => this.armWatchdog();
    recognition.onspeechstart = () => this.armWatchdog();

    recognition.onspeechend = () => {
      if (this.interimText && this.listening) this.scheduleInterimFinalization(SPEECH_END_FINALIZE_MS);
    };

    recognition.onresult = (event) => {
      if (!this.listening || this.handledCycleId === this.cycleId) return;
      this.armWatchdog();

      const firstIndex = typeof event.resultIndex === "number" ? event.resultIndex : event.results.length - 1;
      let finalResult = null;
      let interimText = "";
      for (let index = firstIndex; index < event.results.length; index += 1) {
        if (event.results[index].isFinal) finalResult = event.results[index];
        else interimText += `${event.results[index][0]?.transcript || ""} `;
      }

      if (finalResult) {
        const alternatives = Array.from(finalResult);
        const best = alternatives.reduce((winner, candidate) => (
          (candidate.confidence || 0) > (winner.confidence || 0) ? candidate : winner
        ), alternatives[0]);
        this.emit(best?.transcript?.trim() || finalResult[0]?.transcript?.trim());
        return;
      }

      const interim = interimText.trim();
      if (!interim) return;
      this.interimText = interim;
      this.scheduleInterimFinalization(INTERIM_FINALIZE_MS);
    };

    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        this.listening = false;
        const error = new Error("Microphone access was refused.");
        error.name = "NotAllowedError";
        error.fatal = true;
        this.onError(error);
        return;
      }
      if (event.error === "phrases-not-supported") {
        this.biasEnabled = false;
        try {
          recognition.phrases = [];
        } catch {
          // Older engines have no phrases property.
        }
        this.scheduleRestart(80);
        return;
      }
      if (event.error !== "aborted") this.scheduleRestart(220);
    };

    recognition.onend = () => {
      this.clearWatchdog();
      if (this.recoveryRequested) {
        this.recoveryRequested = false;
        this.clearInterim();
        this.scheduleRestart(60);
        return;
      }
      const pendingInterim = this.interimText;
      this.clearInterim();
      if (pendingInterim && this.listening && this.handledCycleId !== this.cycleId) {
        this.emit(pendingInterim);
        return;
      }
      this.scheduleRestart(120);
    };
  }
}
