// The practice session state machine with fakes: no DOM, audio or network.
import test from "node:test";
import assert from "node:assert/strict";
import { PHASES, PracticeSession } from "../js/session/practice-session.js";

const flush = () => new Promise((resolve) => setImmediate(resolve));

function createSession({ recordings = { quiet: true, closing: true, grounding: true }, prepareServices } = {}) {
  const log = [];
  let clock = 0;
  let intervalCallback = null;
  const pendingGuidance = [];

  const loop = {
    isActive: false,
    prepare: () => log.push("loop.prepare"),
    start() {
      this.isActive = true;
      log.push("loop.start");
    },
    suspend() {
      this.isActive = false;
      log.push("loop.suspend");
    },
    stop() {
      this.isActive = false;
      log.push("loop.stop");
    },
  };

  const guidance = {
    has: (kind) => Boolean(recordings[kind]),
    play(kind) {
      log.push(`play:${kind}`);
      if (!recordings[kind]) return Promise.resolve(false);
      return new Promise((resolve) => pendingGuidance.push(resolve));
    },
    stop() {
      log.push("guidance.stop");
      while (pendingGuidance.length) pendingGuidance.shift()(false);
    },
    finish() {
      pendingGuidance.shift()?.(true);
    },
  };

  const view = {
    current: "practice",
    focus: false,
    shown: [],
    ground: null,
    currentView() {
      return this.current;
    },
    navigate(next, options) {
      session.beforeNavigate(this.current, next, options);
      this.current = next;
      log.push(`navigate:${next}`);
    },
    showPractice(phase, details = {}) {
      this.shown.push({ phase, ...details });
    },
    showGround(stage) {
      this.ground = stage;
    },
    setStatus: () => {},
    setFocusMode(on) {
      this.focus = on;
    },
    clearTranscript: () => log.push("clearTranscript"),
  };

  const session = new PracticeSession({
    loop,
    guidance,
    view,
    prepareServices: prepareServices || (async () => log.push("prepareServices")),
    speakText: async (key) => log.push(`speak:${key}`),
    chime: () => log.push("chime"),
    onFirstSessionComplete: () => log.push("firstSessionComplete"),
    now: () => clock,
    setInterval: (callback) => {
      intervalCallback = callback;
      return 1;
    },
    clearInterval: () => {
      intervalCallback = null;
    },
  });

  return {
    session,
    loop,
    guidance,
    view,
    log,
    advanceClock(ms) {
      clock += ms;
      intervalCallback?.();
    },
    get timerRunning() {
      return intervalCallback !== null;
    },
  };
}

test("a timed session runs opening, practice, closing, then the after-session choices", async () => {
  const { session, guidance, view, log, advanceClock, loop } = createSession();
  session.start({ durationMinutes: 15, openingKind: "quiet" });
  assert.equal(session.phase, PHASES.opening);
  assert.ok(log.includes("prepareServices"), "voice services warm up during the opening");
  assert.equal(view.focus, true);

  guidance.finish();
  await flush();
  assert.equal(session.phase, PHASES.live);
  assert.equal(loop.isActive, true);
  assert.ok(log.includes("firstSessionComplete"));

  advanceClock(14 * 60 * 1000);
  assert.equal(session.phase, PHASES.live, "still live before the end");
  advanceClock(60 * 1000);
  assert.equal(session.phase, PHASES.closing);
  assert.equal(loop.isActive, false);
  assert.ok(log.includes("chime"));

  guidance.finish();
  await flush();
  assert.equal(session.phase, PHASES.postClosing);
  assert.equal(view.shown.at(-1).phase, PHASES.postClosing);
});

test("a missing opening recording waits for the Begin button", async () => {
  const { session, view } = createSession({ recordings: { closing: true } });
  session.start({ durationMinutes: 15, openingKind: "guided" });
  assert.deepEqual(view.shown.at(-1), { phase: PHASES.opening, recordingMissing: true });
  await flush();
  assert.equal(session.phase, PHASES.opening);
  session.completeOpening();
  assert.equal(session.phase, PHASES.live);
});

test("skipping the opening cannot be undone by the recording ending later", async () => {
  const { session, log } = createSession();
  session.start({ durationMinutes: 15, openingKind: "quiet" });
  session.completeOpening();
  session.closeEarly();
  await flush();
  assert.equal(session.phase, PHASES.closing);
  assert.equal(log.filter((entry) => entry === "loop.start").length, 1);
});

test("a refused start returns to the setup screen with the reason", async () => {
  const refusal = Object.assign(new Error("limit"), { messageKey: "dailyCapacityReached" });
  const { session, view, loop } = createSession({ prepareServices: async () => Promise.reject(refusal) });
  session.start({ durationMinutes: 15, openingKind: "quiet" });
  await flush();
  assert.equal(session.phase, PHASES.setup);
  assert.equal(loop.isActive, false);
  assert.deepEqual(view.shown.at(-1), { phase: PHASES.setup, errorKey: "dailyCapacityReached" });
  assert.equal(view.focus, false);
});

test("a missing closing recording is replaced by the spoken text", async () => {
  const { session, guidance, log } = createSession({ recordings: { quiet: true } });
  session.start({ durationMinutes: 15, openingKind: "quiet" });
  guidance.finish();
  await flush();
  session.closeEarly();
  await flush();
  assert.ok(log.includes("speak:closingAudioText"));
  assert.equal(session.phase, PHASES.postClosing);
});

test("continuing after the closing starts an open-ended practice without a timer", async () => {
  const s = createSession();
  s.session.start({ durationMinutes: 15, openingKind: "quiet" });
  s.guidance.finish();
  await flush();
  s.session.closeEarly();
  s.session.continueOpenEnded();
  await flush();
  assert.equal(s.session.phase, PHASES.live);
  assert.equal(s.loop.isActive, true);
  assert.equal(s.timerRunning, false);
});

test("rereading the guide pauses listening and returning resumes it", async () => {
  const { session, guidance, view, loop } = createSession();
  session.start({ durationMinutes: 15, openingKind: "quiet" });
  guidance.finish();
  await flush();

  session.pauseForGuide();
  assert.equal(view.current, "intro");
  assert.equal(loop.isActive, false);
  assert.equal(session.canReturnFromGuide, true);
  assert.equal(session.phase, PHASES.live, "the session is paused, not ended");

  session.resumeFromGuide();
  assert.equal(view.current, "practice");
  assert.equal(loop.isActive, true);
});

test("the timer ending while the guide is open brings the user to the closing", async () => {
  const s = createSession();
  s.session.start({ durationMinutes: 1, openingKind: "quiet" });
  s.guidance.finish();
  await flush();
  s.session.pauseForGuide();
  s.advanceClock(60 * 1000);
  assert.equal(s.view.current, "practice");
  assert.equal(s.session.phase, PHASES.closing);
});

test("grounding stops the practice and offers choices when the guidance ends", async () => {
  const { session, guidance, view, loop } = createSession();
  session.start({ durationMinutes: 15, openingKind: "quiet" });
  guidance.finish();
  await flush();

  session.startGrounding();
  assert.equal(view.current, "ground");
  assert.equal(loop.isActive, false);
  assert.equal(view.ground, "guidance");
  guidance.finish();
  await flush();
  assert.equal(view.ground, "choices");

  session.leaveSupport();
  assert.equal(view.current, "practice");
  assert.equal(session.phase, PHASES.postClosing);
});

test("asking for more support keeps the focus mode on the tips screen", async () => {
  const { session, guidance, view } = createSession();
  session.start({ durationMinutes: 15, openingKind: "quiet" });
  guidance.finish();
  await flush();
  session.startGrounding();
  session.endGroundingGuidance();
  session.openMoreSupport();
  assert.equal(view.current, "support");
  assert.equal(view.focus, true);
  assert.equal(session.phase, PHASES.support);
});

test("leaving the app during the opening releases the microphone", async () => {
  const { session, view, log } = createSession();
  session.start({ durationMinutes: 15, openingKind: "quiet" });
  view.navigate("faq");
  await flush();
  assert.equal(session.phase, PHASES.setup);
  assert.ok(log.includes("loop.stop"));
  assert.ok(log.includes("guidance.stop"));
});

test("a session cannot be started twice", () => {
  const { session, log } = createSession();
  session.start({ durationMinutes: 15, openingKind: "quiet" });
  session.start({ durationMinutes: 15, openingKind: "quiet" });
  assert.equal(log.filter((entry) => entry === "prepareServices").length, 1);
});
