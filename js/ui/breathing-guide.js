// Five minutes of guided breathing: 5 s in, 5 s out, with a soft tone.
// Phases are scheduled against the start time so they do not drift.

const PHASE_MS = 5000;
const PHASE_COUNT = 60;

export function createBreathingGuide({ dom, t, tones, navigate, getView, setStatus, beforeStart }) {
  let cycleId = 0;
  let phaseIndex = 0;
  let startedAt = 0;
  let timer = null;

  function clear() {
    cycleId += 1;
    clearTimeout(timer);
    timer = null;
    tones.stop();
    phaseIndex = 0;
    startedAt = 0;
  }

  function showPhase(isInhale) {
    if (dom.breathingPhase) dom.breathingPhase.textContent = t(isInhale ? "breathingIn" : "breathingOut");
    dom.breathingGuide?.classList.toggle("is-inhale", isInhale);
    dom.breathingGuide?.classList.toggle("is-exhale", !isInhale);
    setStatus(t("breathingStatus"));
  }

  function runPhase(id) {
    if (id !== cycleId || getView() !== "breathing") return;
    if (phaseIndex >= PHASE_COUNT) {
      navigate("support");
      return;
    }
    const isInhale = phaseIndex % 2 === 0;
    showPhase(isInhale);
    tones.play(isInhale);
    phaseIndex += 1;
    const nextPhaseAt = startedAt + phaseIndex * PHASE_MS;
    timer = setTimeout(() => runPhase(id), Math.max(0, nextPhaseAt - Date.now()));
  }

  function start() {
    clear();
    beforeStart();
    navigate("breathing");
    const id = cycleId;
    startedAt = Date.now();
    if (dom.breathingGuide) {
      dom.breathingGuide.classList.remove("is-inhale", "is-exhale");
      dom.breathingGuide.classList.add("is-exhale");
      void dom.breathingGuide.offsetWidth; // restart the CSS animation
    }
    runPhase(id);
  }

  function end() {
    if (getView() === "breathing") navigate("support");
  }

  return { start, end, clear };
}
