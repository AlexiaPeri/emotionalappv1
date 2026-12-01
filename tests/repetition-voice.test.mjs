import test from "node:test";
import assert from "node:assert/strict";
import { prepareTextForSpeech } from "../js/voice/repetition-voice.js";

test("a sentence always ends with punctuation before it is spoken", () => {
  assert.equal(prepareTextForSpeech("You feel lost"), "You feel lost.");
  assert.equal(prepareTextForSpeech("You feel lost."), "You feel lost.");
  assert.equal(prepareTextForSpeech("Am I there?"), "Am I there?");
  assert.equal(prepareTextForSpeech("  You   are angry!  "), "You are angry!");
  assert.equal(prepareTextForSpeech(""), "");
});
