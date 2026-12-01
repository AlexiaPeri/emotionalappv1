// Entry point of the web app: creates the services and connects them to the
// page. The logic lives in the modules:
//   core/      configuration, translations, storage, notes
//   audio/     shared AudioContext, guidance recordings, tones
//   voice/     the repetition loop (recognition, pronouns, voice)
//   session/   the practice session state machine
//   ui/        one module per screen or widget
// See docs/architecture.md for the map and docs/voice-loop.md for the loop.

import { STORAGE_KEYS } from "./core/app-config.js";
import { detectLanguage, translate } from "./core/i18n.js";
import { createNotesStore } from "./core/notes-store.js";
import { storage } from "./core/storage.js";
import { getSharedAudioContext } from "./audio/audio-context.js";
import { GuidancePlayer } from "./audio/guidance-player.js";
import { BreathingTones, playSessionChime } from "./audio/tones.js";
import { BrowserRecognition } from "./voice/browser-recognition.js";
import { cancelBrowserVoice, preloadBrowserVoices, speakWithBrowserVoice } from "./voice/browser-voice.js";
import { DeepgramRecognition } from "./voice/deepgram-recognition.js";
import { LatencyStats } from "./voice/latency-stats.js";
import { RepetitionVoice, VOICE_STYLES } from "./voice/repetition-voice.js";
import { VoiceLoop } from "./voice/voice-loop.js";
import { PHASES, PracticeSession } from "./session/practice-session.js";
import { createBreathingGuide } from "./ui/breathing-guide.js";
import { createContactForm } from "./ui/contact-form.js";
import { applyCopy, renderFaq, renderIntro, renderSupportTips } from "./ui/copy.js";
import { dom } from "./ui/dom.js";
import { createNotesView } from "./ui/notes-view.js";
import { createPracticeView } from "./ui/practice-view.js";
import { SetupPanel } from "./ui/setup-panel.js";
import { createVoiceDebugPanel } from "./ui/voice-debug-panel.js";

// URL switches, no redeploy needed:
//   ?voiceModel=flash     higher-fidelity (slower) Gemini voice
//   ?voiceStyle=grounded  other delivery presets, see STYLE_PRESETS in api/tts.js
//   ?debug=voice          on-screen repetition latency
const params = new URLSearchParams(window.location.search);
const VOICE_MODEL = params.get("voiceModel") === "flash" ? "gemini-3.8-flash-tts" : "gemini-3.8-flash-lite-tts";
const VOICE_STYLE = VOICE_STYLES.includes(params.get("voiceStyle")) ? params.get("voiceStyle") : "reflective";
const VOICE_DEBUG = params.get("debug") === "voice";
const LEGACY_NOTES_KEY = "emerge_reflection_notes";

const LOOP_STATUS_MESSAGES = {
  connecting: "voiceConnecting",
  listening: "listening",
  speaking: "speaking",
  "mic-blocked": "noMic",
  unavailable: "noChrome",
};

const app = {
  lang: detectLanguage(),
  view: "home",
};

const t = (key) => translate(app.lang, key);

function setStatus(message) {
  if (dom.status) dom.status.textContent = message;
}

function setFocusMode(on) {
  document.body.classList.toggle("session-focus", on);
}

function hasSeenIntro() {
  return storage.get(STORAGE_KEYS.introSeen) === "true";
}

// Services

const setup = new SetupPanel({ dom, t, storage, onStart: startPractice });
const practiceView = createPracticeView({ dom, t, setup });
const guidancePlayer = new GuidancePlayer();
const latency = new LatencyStats();
const debugPanel = createVoiceDebugPanel(VOICE_DEBUG);

const repetitionVoice = new RepetitionVoice({
  getAudioContext: getSharedAudioContext,
  getVoice: () => setup.voice,
  getLanguage: () => app.lang,
  model: VOICE_MODEL,
  style: VOICE_STYLE,
});

function stopAllPlayback() {
  guidancePlayer.stop();
  repetitionVoice.stop();
  cancelBrowserVoice();
}

const loop = new VoiceLoop({
  recognizers: [
    {
      name: "deepgram",
      isSupported: () => DeepgramRecognition.isSupported(),
      create: (callbacks, language) => new DeepgramRecognition({ language, ...callbacks }),
    },
    {
      name: "browser",
      isSupported: () => BrowserRecognition.isSupported(),
      create: (callbacks, language) => new BrowserRecognition({ language, ...callbacks }),
    },
  ],
  voice: repetitionVoice,
  fallbackSpeak: (text) => speakWithBrowserVoice(text, app.lang),
  stopFallbackSpeech: cancelBrowserVoice,
  getLanguage: () => app.lang,
  onStatus: (status) => setStatus(t(LOOP_STATUS_MESSAGES[status] || "listening")),
  onExchange: (exchange) => practiceView.appendExchange(exchange),
  onLatency: ({ ms, preparedEarly }) => {
    const sample = latency.record(ms, preparedEarly);
    console.info(`[Emerge voice] repetition started ${sample.ms} ms after end of turn${preparedEarly ? " (prepared early)" : ""}`);
    debugPanel.update(latency);
  },
  onVoiceFallback: (error) => {
    console.error("[Emerge voice] Gemini voice failed, using the browser voice:", error);
    latency.recordFallback();
    debugPanel.update(latency);
  },
  onWarning: (error) => console.warn("[Emerge voice]", error?.message || error),
});

const session = new PracticeSession({
  loop,
  guidance: {
    has: (kind) => guidancePlayer.has(kind),
    play: (kind) => guidancePlayer.play(kind),
    stop: stopAllPlayback,
  },
  view: {
    currentView: () => app.view,
    navigate: (view, options) => setView(view, options),
    showPractice: (phase, details) => practiceView.showPractice(phase, details),
    showGround: (stage) => practiceView.showGround(stage),
    setStatus: (key) => setStatus(t(key)),
    setFocusMode,
    clearTranscript: () => practiceView.clearTranscript(),
  },
  // Runs during the opening so the first repetition is as fast as the next ones.
  prepareServices: async () => {
    getSharedAudioContext();
    repetitionVoice.warmUp();
    loop.prepare();
  },
  speakText: async (key) => {
    try {
      await repetitionVoice.speak(t(key));
    } catch (error) {
      console.warn("[Emerge voice] spoken guidance failed:", error?.message || error);
    }
  },
  chime: playSessionChime,
  onFirstSessionComplete: () => storage.set(STORAGE_KEYS.firstSessionComplete, "true"),
});

const notesView = createNotesView({
  dom,
  t,
  store: createNotesStore({ storage, key: STORAGE_KEYS.notes }),
  getLanguage: () => app.lang,
  navigate: (view) => setView(view),
  setStatus,
  setFocusMode,
});

const breathing = createBreathingGuide({
  dom,
  t,
  tones: new BreathingTones(),
  navigate: (view) => setView(view),
  getView: () => app.view,
  setStatus,
  beforeStart: () => {
    stopAllPlayback();
    getSharedAudioContext();
    setFocusMode(true);
  },
});

const contactForm = createContactForm({ dom, t });

// In the browser console: emergeVoiceStats() prints the latency summary.
window.emergeVoiceStats = () => latency.summary();

// Navigation

function setView(requestedView, { fromPractice = false } = {}) {
  // The guide must be read once before anything else.
  const view = !hasSeenIntro() && !["home", "first", "intro"].includes(requestedView) ? "intro" : requestedView;
  if (view === "intro") storage.set(STORAGE_KEYS.introSeen, "true");

  const previousView = app.view;
  session.beforeNavigate(previousView, view, { fromPractice });
  if (previousView === "breathing" && view !== "breathing") breathing.clear();

  app.view = view;
  document.body.dataset.view = view;
  dom.pageButtons.forEach((button) => {
    const isNotesSubpage = view === "notes-list" && button.dataset.view === "notes";
    button.classList.toggle("active", button.dataset.view === view || isNotesSubpage);
  });
  dom.pages.forEach((page) => {
    const active = page.dataset.view === view;
    page.hidden = !active;
    page.classList.toggle("is-active", active);
  });

  if (view === "practice" && session.phase === PHASES.setup) practiceView.showPractice(PHASES.setup);
  if (view === "notes-list") notesView.render();
  setStatus(loop.isActive ? t("listening") : t("press"));
  if (dom.introReturnButton) dom.introReturnButton.hidden = !(view === "intro" && session.canReturnFromGuide);
}

function setLanguage(lang) {
  app.lang = lang;
  document.documentElement.lang = lang;
  dom.langButtons.forEach((button) => button.classList.toggle("active", button.dataset.lang === lang));
  applyCopy(dom, t);
  setup.render();
  renderIntro(dom.introWritten, t("introReadText"));
  renderFaq(dom.faqList, t("faqItems"));
  renderSupportTips(dom.supportList, t("supportTips"), () => breathing.start());
  notesView.render();
  loop.setLanguage(lang);
  if (!loop.isActive) setStatus(t("press"));
}

function startPractice() {
  setup.clearError();
  if (!loop.isSupported()) {
    setStatus(t("noChrome"));
    setup.showError(t("speechUnavailableVisible"));
    return;
  }
  if (session.phase !== PHASES.setup) return;
  const durationMinutes = setup.selectedDurationMinutes();
  if (durationMinutes === null) {
    setup.render({ showDurationError: true });
    return;
  }
  session.start({ durationMinutes, openingKind: setup.openingMode });
}

// Events

function onActivate(element, handler) {
  element?.addEventListener("click", handler);
  element?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handler(event);
    }
  });
}

function bindEvents() {
  dom.settingsToggle?.addEventListener("click", (event) => {
    event.stopPropagation();
    dom.settingsPanel?.classList.toggle("open");
  });
  dom.settingsPanel?.addEventListener("click", (event) => event.stopPropagation());
  document.addEventListener("click", () => dom.settingsPanel?.classList.remove("open"));

  dom.langButtons.forEach((button) => button.addEventListener("click", () => setLanguage(button.dataset.lang)));
  dom.pageButtons.forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
  dom.firstGuideButton?.addEventListener("click", () => setView("intro"));
  dom.homeStartBtn?.addEventListener("click", () => setView(hasSeenIntro() ? "practice" : "first"));

  // Practice
  setup.bind();
  dom.openingSkipButton?.addEventListener("click", () => session.completeOpening());
  dom.openingBeginButton?.addEventListener("click", () => session.completeOpening());
  dom.practiceRemindButton?.addEventListener("click", () => session.pauseForGuide());
  dom.introReturnButton?.addEventListener("click", () => session.resumeFromGuide());
  dom.practiceCompleteButton?.addEventListener("click", () => session.closeEarly());
  dom.sessionContinueButton?.addEventListener("click", () => session.continueOpenEnded());
  dom.sessionFinishButton?.addEventListener("click", () => session.finishClosing());
  dom.sessionWriteButton?.addEventListener("click", () => notesView.openEditor());
  dom.sessionEndButton?.addEventListener("click", () => session.end());

  // Support
  dom.groundButton?.addEventListener("click", () => session.startGrounding());
  dom.groundEndGuidanceButton?.addEventListener("click", () => session.endGroundingGuidance());
  dom.groundBetterButton?.addEventListener("click", () => session.leaveSupport());
  dom.groundMoreButton?.addEventListener("click", () => session.openMoreSupport());
  dom.supportContinueButton?.addEventListener("click", () => session.leaveSupport());
  dom.breathingEndButton?.addEventListener("click", () => breathing.end());
  // Tapping anywhere on the support screen (outside its buttons) moves on.
  onActivate(dom.supportScreen, (event) => {
    if (event.target.closest(".support-breathing-btn, .support-action-btn")) return;
    session.leaveSupport();
  });

  // After the session, notes, FAQ, contact
  onActivate(dom.endScreen, () => {
    setFocusMode(false);
    setView("faq");
  });
  dom.contactCta?.addEventListener("click", () => {
    contactForm.reset();
    setView("contact");
    document.getElementById("contact-name")?.focus();
  });
  dom.contactBackButton?.addEventListener("click", () => setView("faq"));
  contactForm.bind();
  notesView.bind();

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && app.view === "breathing") setView("support");
    if (!document.hidden && loop.isActive) {
      getSharedAudioContext();
      loop.wake();
    }
  });
  window.addEventListener("pagehide", () => {
    if (app.view === "breathing") breathing.clear();
  });
}

function init() {
  storage.remove(LEGACY_NOTES_KEY);
  bindEvents();
  preloadBrowserVoices();
  setLanguage(app.lang);
  setView("home");
}

init();
