// "My notes" list and the reflection editor ("What emerged?").

const SAVED_CONFIRMATION_MS = 500;

export function createNotesView({ dom, t, store, getLanguage, navigate, setStatus, setFocusMode }) {
  let mode = "new";
  let afterSaveView = "end";
  let saveTimer = null;

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(getLanguage() === "fr" ? "fr-FR" : "en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  }

  function render() {
    if (!dom.notesList || !dom.notesEmpty) return;
    const notes = store.all();
    dom.notesList.replaceChildren();
    dom.notesEmpty.hidden = notes.length > 0;
    notes.forEach((note) => {
      const article = document.createElement("article");
      article.className = "note-item";
      const date = document.createElement("time");
      date.className = "note-date";
      date.dateTime = note.createdAt;
      date.textContent = formatDate(note.createdAt);
      const text = document.createElement("p");
      text.className = "note-text";
      text.textContent = note.text;
      article.append(date, text);
      dom.notesList.appendChild(article);
    });
  }

  function resetEditor() {
    clearTimeout(saveTimer);
    saveTimer = null;
    mode = "new";
    afterSaveView = "end";
    if (dom.reflectInput) dom.reflectInput.value = "";
    const button = dom.reflectSendButton;
    if (button) {
      button.disabled = false;
      button.classList.remove("is-saved");
      button.innerHTML = '<span aria-hidden="true">→</span>';
      button.setAttribute("aria-label", t("reflectSendLabel"));
    }
  }

  // After a session: a new note, then the thank-you screen.
  // From "My notes": today's notes as one text, then back to the list.
  function openEditor({ editToday = false } = {}) {
    setFocusMode(false);
    resetEditor();
    mode = editToday ? "today" : "new";
    afterSaveView = editToday ? "notes-list" : "end";
    if (editToday && dom.reflectInput) dom.reflectInput.value = store.todayText();
    navigate("reflect");
    dom.reflectInput?.focus();
  }

  function submit(event) {
    event.preventDefault();
    const text = dom.reflectInput?.value.trim() || "";
    if (!text) {
      setStatus(t("reflectEmptyStatus"));
      dom.reflectInput?.focus();
      return;
    }
    if (mode === "today") store.saveToday(text);
    else store.add(text);
    render();
    if (dom.reflectSendButton) {
      dom.reflectSendButton.disabled = true;
      dom.reflectSendButton.classList.add("is-saved");
      dom.reflectSendButton.textContent = t("reflectSaved");
    }
    const nextView = afterSaveView;
    saveTimer = setTimeout(() => {
      saveTimer = null;
      navigate(nextView);
      resetEditor();
    }, SAVED_CONFIRMATION_MS);
  }

  function bind() {
    dom.notesAddTodayButton?.addEventListener("click", () => openEditor({ editToday: true }));
    dom.notesReadButton?.addEventListener("click", () => navigate("notes-list"));
    dom.reflectForm?.addEventListener("submit", submit);
    dom.reflectSendButton?.addEventListener("click", (event) => {
      event.preventDefault();
      if (dom.reflectSendButton.disabled) return;
      if (dom.reflectForm?.requestSubmit) dom.reflectForm.requestSubmit();
      else submit(event);
    });
  }

  return { bind, render, openEditor };
}
