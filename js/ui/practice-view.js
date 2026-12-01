import { PHASES } from "../session/practice-session.js";

// Shows the practice screen for a session phase. Which panels are visible in
// which phase is declared once here; every panel not listed is hidden.

const VISIBLE_PANELS = {
  [PHASES.setup]: ["practiceSetup", "practiceFocus"],
  [PHASES.opening]: ["practiceLive", "openingStage"],
  [PHASES.live]: ["practiceLive", "practiceFocus", "practiceSupportActions", "groundButton"],
  [PHASES.closing]: ["practiceLive", "closingPanel"],
  [PHASES.postClosing]: ["practiceLive", "postClosingActions"],
};
const ALL_PANELS = [...new Set(Object.values(VISIBLE_PANELS).flat())];

const OPENING_TITLES = {
  full: "openingFullTitle",
  guided: "openingGuidedTitle",
  quiet: "openingQuietScreenTitle",
};
const MAX_TRANSCRIPT_BUBBLES = 20;

export function createPracticeView({ dom, t, setup }) {
  function setHidden(element, hidden) {
    if (element) element.hidden = hidden;
  }

  function showOpening(recordingMissing) {
    const openingMode = setup.openingMode;
    if (dom.openingStageTitle) dom.openingStageTitle.textContent = t(OPENING_TITLES[openingMode] || OPENING_TITLES.quiet);
    if (dom.openingMissingCopy) {
      dom.openingMissingCopy.textContent = t(openingMode === "guided" ? "openingMissingCopy" : "openingRecordingUnavailable");
    }
    setHidden(dom.openingGuidanceStatus, recordingMissing);
    setHidden(dom.openingMissingPanel, !recordingMissing);
    setHidden(dom.openingSkipButton, recordingMissing);
    setHidden(dom.openingBeginButton, !recordingMissing);
  }

  function addBubble(type, text) {
    if (!dom.transcript) return;
    const bubble = document.createElement("div");
    bubble.className = `bubble ${type === "user" ? "user-bubble" : "voice-bubble"}`;
    const label = document.createElement("div");
    label.className = "label";
    label.textContent = type === "user" ? t("you") : t("voice");
    const content = document.createElement("div");
    content.textContent = text;
    bubble.append(label, content);
    dom.transcript.appendChild(bubble);
    while (dom.transcript.children.length > MAX_TRANSCRIPT_BUBBLES) {
      dom.transcript.removeChild(dom.transcript.firstChild);
    }
    dom.transcript.scrollTop = dom.transcript.scrollHeight;
  }

  return {
    showPractice(phase, { recordingMissing = false, errorKey = null } = {}) {
      const visible = VISIBLE_PANELS[phase];
      if (!visible) return;
      ALL_PANELS.forEach((key) => setHidden(dom[key], !visible.includes(key)));

      if (phase === PHASES.opening) {
        showOpening(recordingMissing);
        setup.setBusy(true);
      }
      if (phase === PHASES.closing) setHidden(dom.closingGuidanceStatus, false);
      if (phase === PHASES.setup) {
        setup.setBusy(false);
        setup.render();
        if (errorKey) setup.showError(t(errorKey));
        else setup.clearError();
      }
    },

    showGround(stage) {
      const guiding = stage === "guidance";
      setHidden(dom.groundGuidanceIndicator, !guiding);
      setHidden(dom.groundEndGuidanceButton, !guiding);
      setHidden(dom.groundActions, guiding);
    },

    appendExchange({ heard, reflection }) {
      addBubble("user", heard);
      addBubble("voice", reflection);
    },

    clearTranscript() {
      dom.transcript?.replaceChildren();
    },
  };
}
