import { STORAGE_KEYS } from "../core/app-config.js";

// The choices made before a practice: duration, opening, voice, movement
// reminders. Owns the setup screen controls and the custom duration picker.

export const REPETITION_VOICES = ["Callirrhoe", "Umbriel"];
const DEFAULT_VOICE = "Callirrhoe";
const MALE_VOICE = "Umbriel";
const RECOMMENDED_MINUTES = 15;
const CUSTOM_RANGE = { min: 3, max: 60, initial: 20 };

export class SetupPanel {
  constructor({ dom, t, storage, onStart }) {
    this.dom = dom;
    this.t = t;
    this.storage = storage;
    this.onStart = onStart;

    const savedVoice = storage.get(STORAGE_KEYS.geminiVoice);
    this.choices = {
      durationMode: "recommended",
      openingMode: storage.get(STORAGE_KEYS.firstSessionComplete) === "true" ? "quiet" : "full",
      voice: REPETITION_VOICES.includes(savedVoice) ? savedVoice : DEFAULT_VOICE,
      // Not wired to any audio yet: the reminder recordings do not exist.
      movementReminders: false,
    };
  }

  get voice() {
    return this.choices.voice;
  }

  get openingMode() {
    return this.choices.openingMode;
  }

  // Minutes, or null when the custom value is invalid.
  selectedDurationMinutes() {
    if (this.choices.durationMode === "recommended") return RECOMMENDED_MINUTES;
    const value = Number(this.dom.durationCustomInput?.value);
    if (!Number.isFinite(value) || value < CUSTOM_RANGE.min || value > CUSTOM_RANGE.max) return null;
    return value;
  }

  bind() {
    const { dom } = this;
    this.populateCustomDurations();
    dom.durationRecommendedButton?.addEventListener("click", () => this.setDurationMode("recommended"));
    dom.durationCustomInput?.addEventListener("change", () => this.clearError());
    dom.durationCustomChoice?.addEventListener("click", () => this.openCustomPicker());
    dom.customDurationCancel?.addEventListener("click", () => this.closeCustomPicker());
    dom.customDurationDone?.addEventListener("click", () => {
      this.choices.durationMode = "custom";
      this.render();
      this.closeCustomPicker();
    });
    dom.customDurationModal?.addEventListener("click", (event) => {
      if (event.target === dom.customDurationModal) this.closeCustomPicker();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && dom.customDurationModal && !dom.customDurationModal.hidden) {
        this.closeCustomPicker();
      }
    });
    dom.openingChoices.forEach((button) => {
      button.addEventListener("click", () => {
        this.choices.openingMode = button.dataset.opening;
        this.clearError();
        this.render();
      });
    });
    dom.voiceChoices.forEach((button) => {
      button.addEventListener("click", () => {
        this.choices.voice = button.dataset.voice;
        this.storage.set(STORAGE_KEYS.geminiVoice, this.choices.voice);
        this.render();
      });
    });
    dom.movementRemindersInput?.addEventListener("change", () => {
      this.choices.movementReminders = dom.movementRemindersInput.checked;
      this.clearError();
      this.render();
    });
    dom.practiceBeginButton?.addEventListener("click", () => this.onStart());
  }

  setDurationMode(mode) {
    this.choices.durationMode = mode;
    this.render();
  }

  render({ showDurationError = false } = {}) {
    const { dom, choices, t } = this;
    const isCustom = choices.durationMode === "custom";
    const hasInvalidCustom = isCustom && this.selectedDurationMinutes() === null;
    dom.durationRecommendedButton?.classList.toggle("is-selected", choices.durationMode === "recommended");
    dom.durationCustomChoice?.classList.toggle("is-selected", isCustom);
    if (showDurationError && hasInvalidCustom) this.showError(t("durationError"));
    else if (!hasInvalidCustom) this.clearError();

    dom.openingChoices.forEach((button) => {
      const selected = button.dataset.opening === choices.openingMode;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-checked", String(selected));
    });
    if (dom.movementRemindersInput) dom.movementRemindersInput.checked = choices.movementReminders;
    dom.voiceChoices.forEach((button) => {
      const selected = button.dataset.voice === choices.voice;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-checked", String(selected));
    });
    if (dom.practiceBeginButton && !dom.practiceBeginButton.disabled) dom.practiceBeginButton.textContent = t("practiceStart");
    if (dom.settingsVoiceSummary) {
      dom.settingsVoiceSummary.textContent = choices.voice === MALE_VOICE ? t("voiceMaleTitle") : t("voiceFemaleTitle");
      dom.settingsToggle?.classList.add("has-key");
    }
  }

  // The Begin button shows "Starting…" while the opening runs.
  setBusy(busy) {
    const button = this.dom.practiceBeginButton;
    if (!button) return;
    button.disabled = busy;
    button.textContent = this.t(busy ? "practiceStarting" : "practiceStart");
  }

  showError(message) {
    const element = this.dom.durationError;
    if (!element) return;
    element.textContent = message;
    element.classList.add("is-visible");
  }

  clearError() {
    const element = this.dom.durationError;
    if (!element) return;
    element.textContent = "";
    element.classList.remove("is-visible");
  }

  populateCustomDurations() {
    const input = this.dom.durationCustomInput;
    if (!input) return;
    const selected = Number(input.value) || CUSTOM_RANGE.initial;
    input.replaceChildren();
    for (let minutes = CUSTOM_RANGE.min; minutes <= CUSTOM_RANGE.max; minutes += 1) {
      const option = document.createElement("option");
      option.value = String(minutes);
      option.textContent = `${minutes} min`;
      input.appendChild(option);
    }
    input.value = String(Math.min(CUSTOM_RANGE.max, Math.max(CUSTOM_RANGE.min, selected)));
  }

  openCustomPicker() {
    const { dom } = this;
    if (!dom.customDurationModal) return;
    dom.customDurationModal.hidden = false;
    document.body.classList.add("modal-open");
    dom.durationCustomInput?.focus();
    dom.durationCustomInput?.selectedOptions?.[0]?.scrollIntoView({ block: "center" });
  }

  closeCustomPicker() {
    const { dom } = this;
    if (!dom.customDurationModal) return;
    dom.customDurationModal.hidden = true;
    document.body.classList.remove("modal-open");
    dom.durationCustomChoice?.focus();
  }
}
