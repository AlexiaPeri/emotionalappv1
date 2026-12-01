import { speechLocale } from "../core/i18n.js";

// Last-resort voice when Gemini fails: the browser's built-in speech synthesis.

const PREFERRED_VOICES = {
  en: ["alex", "daniel", "fred", "google uk english male", "microsoft david", "thomas"],
  fr: ["thomas", "alex", "antoine", "google français", "google french"],
};

function pickVoice(lang) {
  const voices = globalThis.speechSynthesis?.getVoices() || [];
  const preferredNames = PREFERRED_VOICES[lang] || PREFERRED_VOICES.en;
  return voices.find((voice) => preferredNames.some((name) => voice.name?.toLowerCase().includes(name)))
    || voices.find((voice) => voice.lang.startsWith(lang) && !voice.localService)
    || voices.find((voice) => voice.lang.startsWith(lang))
    || null;
}

// Voices load asynchronously in some browsers: ask early so they are ready.
export function preloadBrowserVoices() {
  const synthesis = globalThis.speechSynthesis;
  if (!synthesis) return;
  synthesis.onvoiceschanged = () => synthesis.getVoices();
  synthesis.getVoices();
}

export function speakWithBrowserVoice(text, lang) {
  const synthesis = globalThis.speechSynthesis;
  if (!synthesis) return Promise.resolve();
  return new Promise((resolve) => {
    synthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechLocale(lang);
    utterance.rate = 0.98;
    utterance.pitch = 1.0;
    utterance.volume = 1;
    const voice = pickVoice(lang);
    if (voice) utterance.voice = voice;
    utterance.onend = resolve;
    utterance.onerror = resolve;
    synthesis.speak(utterance);
  });
}

export function cancelBrowserVoice() {
  globalThis.speechSynthesis?.cancel();
}
