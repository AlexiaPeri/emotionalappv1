// The repetition loop with a fake microphone and a fake voice: no network,
// no Gemini or Deepgram usage.
import test from "node:test";
import assert from "node:assert/strict";
import { VoiceLoop } from "../js/voice/voice-loop.js";

const flush = () => new Promise((resolve) => setImmediate(resolve));

class FakeRecognizer {
  constructor(callbacks, { failOn = null } = {}) {
    this.callbacks = callbacks;
    this.failOn = failOn;
    this.calls = [];
  }
  async prepare() {
    this.calls.push("prepare");
    if (this.failOn === "prepare") throw Object.assign(new Error("no mic"), { name: "NotAllowedError" });
  }
  async resume() {
    this.calls.push("resume");
    if (this.failOn === "resume") throw new Error("connection failed");
  }
  pause() {
    this.calls.push("pause");
  }
  async stop() {
    this.calls.push("stop");
  }
  say(text) {
    this.callbacks.onTranscript(text, null, 1000);
  }
}

class FakeVoice {
  constructor() {
    this.spoken = [];
    this.prefetched = [];
    this.cancelled = 0;
    this.stopped = 0;
    this.pending = null;
    this.failWith = null;
  }
  prefetch(text) {
    this.prefetched.push(text);
  }
  cancelPrefetch() {
    this.cancelled += 1;
  }
  hasPrefetchFor(text) {
    return this.prefetched.includes(text);
  }
  speak(text, { onFirstAudio } = {}) {
    this.spoken.push(text);
    if (this.failWith) return Promise.reject(this.failWith);
    onFirstAudio?.(1250);
    return new Promise((resolve) => {
      this.pending = resolve;
    });
  }
  finish() {
    this.pending?.(true);
    this.pending = null;
  }
  stop() {
    this.stopped += 1;
    this.pending?.(false);
    this.pending = null;
  }
}

function createLoop({ recognizers = null, ...options } = {}) {
  const created = [];
  const events = { statuses: [], exchanges: [], latencies: [], fallbacks: [], fallbackSpoken: [] };
  const voice = new FakeVoice();
  const factory = (name, recognizerOptions = {}) => ({
    name,
    isSupported: () => true,
    create: (callbacks) => {
      const recognizer = new FakeRecognizer(callbacks, recognizerOptions);
      created.push({ name, recognizer });
      return recognizer;
    },
  });
  const loop = new VoiceLoop({
    recognizers: recognizers ? recognizers(factory) : [factory("primary")],
    voice,
    fallbackSpeak: async (text) => events.fallbackSpoken.push(text),
    onStatus: (status) => events.statuses.push(status),
    onExchange: (exchange) => events.exchanges.push(exchange),
    onLatency: (sample) => events.latencies.push(sample),
    onVoiceFallback: (error) => events.fallbacks.push(error),
    resumeDelayMs: 0,
    setTimer: (callback) => {
      queueMicrotask(callback);
      return 1;
    },
    clearTimer: () => {},
    ...options,
  });
  return { loop, voice, events, created, recognizer: () => created[created.length - 1]?.recognizer };
}

test("a finished sentence is repeated with the pronouns reflected, then listening resumes", async () => {
  const { loop, voice, events, recognizer } = createLoop();
  loop.start();
  await flush();
  assert.equal(events.statuses.at(-1), "listening");

  recognizer().say("I feel tired");
  assert.deepEqual(events.exchanges, [{ heard: "I feel tired", reflection: "You feel tired" }]);
  assert.deepEqual(voice.spoken, ["You feel tired"]);
  assert.ok(recognizer().calls.includes("pause"), "the microphone is paused while the app speaks");
  assert.equal(loop.isSpeaking, true);

  voice.finish();
  await flush();
  assert.equal(loop.isSpeaking, false);
  assert.equal(recognizer().calls.filter((call) => call === "resume").length, 2);
  assert.deepEqual(events.latencies, [{ ms: 250, preparedEarly: false }]);
});

test("nothing said while the app speaks is repeated", async () => {
  const { loop, voice, recognizer } = createLoop();
  loop.start();
  await flush();
  recognizer().say("I am angry");
  recognizer().say("something overheard");
  assert.deepEqual(voice.spoken, ["You are angry"]);
});

test("fillers and noise are ignored and cancel the early preparation", async () => {
  const { loop, voice, events, recognizer } = createLoop();
  loop.start();
  await flush();
  recognizer().say("um");
  assert.equal(events.exchanges.length, 0);
  assert.equal(voice.cancelled, 1);
});

test("an early end of turn prepares the reflected sentence", async () => {
  const { loop, voice, events, recognizer } = createLoop();
  loop.start();
  await flush();
  recognizer().callbacks.onEagerTranscript("I'm scared");
  assert.deepEqual(voice.prefetched, ["You're scared"]);
  recognizer().say("I'm scared");
  voice.finish();
  await flush();
  assert.equal(events.latencies[0].preparedEarly, true);
});

test("when the Gemini voice fails, the browser voice says the sentence", async () => {
  const { loop, voice, events, recognizer } = createLoop();
  voice.failWith = Object.assign(new Error("timeout"), { name: "TimeoutError" });
  loop.start();
  await flush();
  recognizer().say("I miss her");
  await flush();
  assert.deepEqual(events.fallbackSpoken, ["You miss her"]);
  assert.equal(events.fallbacks.length, 1);
  assert.equal(loop.isSpeaking, false);
});

test("stopping during a repetition does not resume listening", async () => {
  const { loop, voice, recognizer } = createLoop();
  loop.start();
  await flush();
  const first = recognizer();
  first.say("I feel lost");
  loop.stop();
  await flush();
  assert.equal(voice.stopped >= 1, true);
  assert.equal(loop.isActive, false);
  assert.equal(first.calls.filter((call) => call === "resume").length, 1);
  assert.ok(first.calls.includes("stop"));
});

test("suspend keeps the recognizer and start picks up again", async () => {
  const { loop, created } = createLoop();
  loop.start();
  await flush();
  loop.suspend();
  loop.start();
  await flush();
  assert.equal(created.length, 1);
  assert.deepEqual(created[0].recognizer.calls, ["resume", "pause", "resume"]);
});

test("when the first recognizer fails, the loop switches to the fallback", async () => {
  const { loop, created, events } = createLoop({
    recognizers: (factory) => [factory("deepgram", { failOn: "resume" }), factory("browser")],
  });
  loop.start();
  await flush();
  await flush();
  assert.deepEqual(created.map((entry) => entry.name), ["deepgram", "browser"]);
  assert.equal(events.statuses.at(-1), "listening");
  assert.equal(loop.recognizerName, "browser");
});

test("when every recognizer fails, the loop stops and reports why", async () => {
  const { loop, events } = createLoop({
    recognizers: (factory) => [factory("deepgram", { failOn: "prepare" })],
  });
  loop.prepare();
  await flush();
  loop.start();
  await flush();
  assert.equal(loop.isActive, false);
  assert.equal(events.statuses.at(-1), "mic-blocked");
});

test("a recognizer that was replaced cannot trigger a repetition", async () => {
  const { loop, voice, created } = createLoop();
  loop.start();
  await flush();
  loop.stop();
  loop.start();
  await flush();
  created[0].recognizer.say("I am old news");
  assert.deepEqual(voice.spoken, []);
  created[1].recognizer.say("I am here");
  assert.deepEqual(voice.spoken, ["You are here"]);
});
