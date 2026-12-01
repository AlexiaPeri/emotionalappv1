// One AudioContext for every sound the app makes (repetition voice, chime,
// breathing tones). Mobile browsers only let it play once it has been created
// or resumed from a user gesture, so call it from click handlers first.

let sharedContext = null;

export function getSharedAudioContext() {
  const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AudioContext) return null;
  if (!sharedContext) sharedContext = new AudioContext({ latencyHint: "interactive" });
  if (sharedContext.state !== "running") sharedContext.resume?.().catch(() => {});
  return sharedContext;
}
