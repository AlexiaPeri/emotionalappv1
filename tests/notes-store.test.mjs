import test from "node:test";
import assert from "node:assert/strict";
import { createNotesStore } from "../js/core/notes-store.js";

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    get: (key) => values.get(key) ?? null,
    set: (key, value) => {
      values.set(key, value);
      return true;
    },
    remove: (key) => values.delete(key),
  };
}

const KEY = "notes";

test("notes are added and listed oldest first", () => {
  let now = new Date("2026-12-01T10:00:00");
  const store = createNotesStore({ storage: memoryStorage(), key: KEY, now: () => now });
  store.add("  second thought ");
  now = new Date("2026-11-30T09:00:00");
  store.add("first thought");
  assert.deepEqual(store.all().map((note) => note.text), ["first thought", "second thought"]);
});

test("today's notes are edited as one text and other days are kept", () => {
  let now = new Date("2026-11-30T09:00:00");
  const store = createNotesStore({ storage: memoryStorage(), key: KEY, now: () => now });
  store.add("yesterday");
  now = new Date("2026-12-01T08:00:00");
  store.add("morning");
  now = new Date("2026-12-01T12:00:00");
  store.add("noon");
  assert.equal(store.todayText(), "morning\n\nnoon");

  store.saveToday("morning and noon, rewritten");
  const notes = store.all();
  assert.equal(notes.length, 2);
  assert.equal(notes[0].text, "yesterday");
  assert.equal(notes[1].text, "morning and noon, rewritten");
  assert.equal(notes[1].createdAt, new Date("2026-12-01T08:00:00").toISOString());
});

test("corrupted or foreign data is ignored instead of breaking the page", () => {
  const store = createNotesStore({ storage: memoryStorage({ [KEY]: "{not json" }), key: KEY });
  assert.deepEqual(store.all(), []);
  const mixed = createNotesStore({
    storage: memoryStorage({ [KEY]: JSON.stringify([{ text: "" }, null, { text: "kept", createdAt: "2026-01-01" }]) }),
    key: KEY,
  });
  assert.deepEqual(mixed.all().map((note) => note.text), ["kept"]);
});
