// Reflection notes, stored only on this device. No DOM here: the store is
// tested in tests/notes-store.test.mjs.

export function isSameLocalDay(value, reference) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  return date.getFullYear() === reference.getFullYear()
    && date.getMonth() === reference.getMonth()
    && date.getDate() === reference.getDate();
}

const byCreationDate = (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();

export function createNotesStore({ storage, key, now = () => new Date() }) {
  function load() {
    try {
      const parsed = JSON.parse(storage.get(key) || "[]");
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((note) => note && typeof note.text === "string" && note.text.trim());
    } catch {
      return [];
    }
  }

  function persist(notes) {
    return storage.set(key, JSON.stringify(notes));
  }

  function todayNotes() {
    const today = now();
    return load().filter((note) => isSameLocalDay(note.createdAt, today)).sort(byCreationDate);
  }

  return {
    all() {
      return load().sort(byCreationDate);
    },

    add(text) {
      const createdAt = now().toISOString();
      return persist([...load(), { id: String(now().getTime()), createdAt, text: text.trim() }]);
    },

    todayText() {
      return todayNotes().map((note) => note.text).join("\n\n");
    },

    // Today's notes are edited as one text: replace them with a single note
    // that keeps the identity and creation date of the first one.
    saveToday(text) {
      const today = now();
      const [first] = todayNotes();
      const otherDays = load().filter((note) => !isSameLocalDay(note.createdAt, today));
      const note = {
        id: first?.id || String(today.getTime()),
        createdAt: first?.createdAt || today.toISOString(),
        updatedAt: today.toISOString(),
        text: text.trim(),
      };
      return persist([...otherDays, note]);
    },
  };
}
