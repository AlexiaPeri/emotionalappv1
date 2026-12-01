// The practice session as one explicit state machine, independent of the DOM.
//
//   setup ──▶ opening ──▶ live ──▶ closing ──▶ postClosing
//                          │  ▲        │
//                          │  └────────┘ "Continue the session" (open-ended live)
//                          └──▶ support (grounding, breathing) ──▶ postClosing
//
// `phase` is the single source of truth. Every async step (guidance audio,
// spoken fallback) captures `generation` and stops if it changed meanwhile, so
// a cancelled step can never move the session forward.
//
// Dependencies (all injected, faked in tests/practice-session.test.mjs):
//   loop      VoiceLoop: prepare(), start(), suspend(), stop(), isActive
//   guidance  { has(kind), play(kind) -> Promise<bool>, stop() }
//   view      { currentView(), navigate(view, options), showPractice(phase, details),
//               showGround(stage), setStatus(key), setFocusMode(on), clearTranscript() }
//   prepareServices(minutes) -> Promise   rejects with error.messageKey to refuse the start
//   speakText(key) -> Promise             spoken fallback when a recording is missing
//   chime(), onFirstSessionComplete()

export const PHASES = Object.freeze({
  setup: "setup",
  opening: "opening",
  live: "live",
  closing: "closing",
  postClosing: "postClosing",
  support: "support",
});

const MINUTE_MS = 60 * 1000;
const TIMER_TICK_MS = 1000;

export class PracticeSession {
  constructor({
    loop,
    guidance,
    view,
    prepareServices = async () => {},
    speakText = async () => {},
    chime = () => {},
    onFirstSessionComplete = () => {},
    now = () => Date.now(),
    setInterval: startInterval = (callback, delay) => setInterval(callback, delay),
    clearInterval: stopInterval = (timer) => clearInterval(timer),
  }) {
    this.loop = loop;
    this.guidance = guidance;
    this.view = view;
    this.prepareServices = prepareServices;
    this.speakText = speakText;
    this.chime = chime;
    this.onFirstSessionComplete = onFirstSessionComplete;
    this.now = now;
    this.startInterval = startInterval;
    this.stopInterval = stopInterval;

    this.phase = PHASES.setup;
    this.generation = 0;
    this.durationMinutes = 0;
    this.timedLive = false;
    this.endsAt = 0;
    this.timer = null;
    this.guideReturn = null;
  }

  get isLive() {
    return this.phase === PHASES.live;
  }

  // Setup ▶ opening ▶ live

  async start({ durationMinutes, openingKind }) {
    if (this.phase !== PHASES.setup) return;
    const generation = this.advance();
    this.durationMinutes = durationMinutes;
    this.phase = PHASES.opening;
    const hasRecording = this.guidance.has(openingKind);
    this.view.setFocusMode(true);
    this.view.showPractice(PHASES.opening, { recordingMissing: !hasRecording });

    // Runs during the opening: access check, warm-up, microphone.
    this.prepareServices(durationMinutes).catch((error) => {
      if (generation === this.generation) this.abortStart(error);
    });

    if (!hasRecording) return;
    this.view.setStatus("openingPreparing");
    const finished = await this.guidance.play(openingKind);
    if (generation !== this.generation) return;
    if (!finished) {
      this.view.showPractice(PHASES.opening, { recordingMissing: true });
      return;
    }
    this.completeOpening();
  }

  // "Skip guidance", or "Begin" when the opening recording is missing.
  completeOpening() {
    if (this.phase !== PHASES.opening) return;
    this.advance();
    this.guidance.stop();
    this.onFirstSessionComplete();
    this.beginLive({ durationMs: this.durationMinutes * MINUTE_MS, clearTranscript: true });
  }

  abortStart(error) {
    this.reset();
    this.view.showPractice(PHASES.setup, { errorKey: error?.messageKey || "sessionUnavailable" });
  }

  beginLive({ durationMs = null, clearTranscript = false } = {}) {
    this.phase = PHASES.live;
    this.timedLive = Boolean(durationMs);
    this.view.setFocusMode(true);
    this.view.showPractice(PHASES.live);
    if (clearTranscript) this.view.clearTranscript();
    this.loop.start();
    if (durationMs) this.startTimer(durationMs);
  }

  // Live ▶ closing ▶ postClosing

  // "End session" during the practice.
  closeEarly() {
    if (this.phase !== PHASES.live) return;
    this.clearTimer();
    this.loop.stop();
    this.beginClosing();
  }

  finishTimed() {
    if (this.phase !== PHASES.live || !this.timedLive) return;
    this.clearTimer();
    this.loop.stop();
    this.chime();
    this.beginClosing();
  }

  async beginClosing() {
    if (this.view.currentView() !== "practice") this.view.navigate("practice");
    const generation = this.advance();
    this.phase = PHASES.closing;
    this.view.setFocusMode(true);
    this.view.showPractice(PHASES.closing);
    this.view.setStatus("closingStatus");
    if (!await this.playGuidance("closing", "closingAudioText", generation)) return;
    this.showPostClosing();
  }

  // "Continue the session": open-ended practice, no timer.
  continueOpenEnded() {
    if (this.phase !== PHASES.closing) return;
    this.advance();
    this.guidance.stop();
    this.beginLive();
  }

  // "Finish the session".
  finishClosing() {
    if (this.phase !== PHASES.closing) return;
    this.advance();
    this.guidance.stop();
    this.showPostClosing();
  }

  showPostClosing() {
    this.phase = PHASES.postClosing;
    this.view.setFocusMode(true);
    this.view.showPractice(PHASES.postClosing);
    this.view.setStatus("postClosingStatus");
  }

  // "End" after the session: thank-you screen.
  end() {
    this.reset();
    this.view.navigate("end");
  }

  // Support: grounding, then choices

  async startGrounding() {
    const generation = this.advance();
    this.clearTimer();
    this.loop.stop();
    this.phase = PHASES.support;
    this.view.setFocusMode(true);
    this.view.showGround("guidance");
    this.view.navigate("ground");
    this.view.setStatus("groundStatus");
    if (!await this.playGuidance("grounding", "groundText", generation)) return;
    this.view.showGround("choices");
  }

  // "End the guidance" on the grounding screen.
  endGroundingGuidance() {
    if (this.phase !== PHASES.support) return;
    this.advance();
    this.guidance.stop();
    this.view.showGround("choices");
    this.view.setStatus("groundStatus");
  }

  // "I still need support": the list of tips.
  openMoreSupport() {
    // Leaving the grounding screen resets the session; the support flow
    // then continues on its own.
    this.view.navigate("support");
    this.advance();
    this.guidance.stop();
    this.phase = PHASES.support;
    this.view.setFocusMode(true);
  }

  // "I feel a little better" / "Continue": back to the after-session choices.
  leaveSupport() {
    this.reset();
    this.view.navigate("practice");
    this.showPostClosing();
  }

  // Rereading the guide during the practice

  pauseForGuide() {
    this.guideReturn = {
      view: this.view.currentView(),
      resumeListening: this.loop.isActive,
    };
    this.loop.suspend();
    this.guidance.stop();
    this.view.navigate("intro", { fromPractice: true });
  }

  get canReturnFromGuide() {
    return Boolean(this.guideReturn?.resumeListening) && this.phase === PHASES.live;
  }

  resumeFromGuide() {
    const guideReturn = this.guideReturn;
    this.guideReturn = null;
    if (!guideReturn) return;
    this.view.navigate(guideReturn.view);
    if (this.phase !== PHASES.live) return;
    if (guideReturn.view === "practice") this.view.showPractice(PHASES.live);
    if (guideReturn.resumeListening) this.loop.start();
  }

  // Navigation

  // Called by the page before it changes screen. Leaving a screen cancels the
  // guidance playing on it; leaving the practice ends the session.
  beforeNavigate(fromView, toView, { fromPractice = false } = {}) {
    if (!(toView === "intro" && fromPractice)) this.guideReturn = null;
    if (fromView === toView) return;

    const leavingGuidance = (this.phase === PHASES.opening || this.phase === PHASES.closing) && toView !== "practice";
    const leavingGrounding = fromView === "ground";
    const leavingFinishedSession = this.phase === PHASES.postClosing && fromView === "practice";
    const leavingLivePractice = this.loop.isActive && toView !== "practice" && toView !== "ground";

    if (leavingGuidance || leavingGrounding || leavingFinishedSession || leavingLivePractice) {
      this.reset();
    }
  }

  // Stops everything and returns to the setup screen state.
  reset() {
    this.advance();
    this.clearTimer();
    this.loop.stop();
    this.guidance.stop();
    this.phase = PHASES.setup;
    this.timedLive = false;
    this.view.setFocusMode(false);
  }

  // Internals

  advance() {
    this.generation += 1;
    return this.generation;
  }

  // Plays a recording, or speaks its text when the recording is missing or
  // fails. Resolves false if the session moved on meanwhile.
  async playGuidance(kind, fallbackTextKey, generation) {
    const finished = await this.guidance.play(kind);
    if (generation !== this.generation) return false;
    if (!finished) {
      await this.speakText(fallbackTextKey);
      if (generation !== this.generation) return false;
    }
    return true;
  }

  startTimer(durationMs) {
    this.clearTimer();
    this.endsAt = this.now() + durationMs;
    this.timer = this.startInterval(() => {
      if (this.now() >= this.endsAt) this.finishTimed();
    }, TIMER_TICK_MS);
  }

  clearTimer() {
    if (this.timer !== null) this.stopInterval(this.timer);
    this.timer = null;
    this.endsAt = 0;
  }
}
