// Alexia's recorded guidance (opening, closing, grounding).
// A track set to null has not been recorded yet: the session shows its
// written version instead.

export const GUIDANCE_TRACKS = {
  quiet: new URL("../../audio/02-opening-quiet.m4a", import.meta.url).href,
  guided: null,
  full: new URL("../../audio/01-opening-full.m4a", import.meta.url).href,
  closing: new URL("../../audio/03-closing.m4a", import.meta.url).href,
  grounding: new URL("../../audio/04-grounding.m4a", import.meta.url).href,
};

export class GuidancePlayer {
  constructor(tracks = GUIDANCE_TRACKS) {
    this.tracks = tracks;
    this.audio = null;
    this.finish = null;
  }

  has(kind) {
    return Boolean(this.tracks[kind]);
  }

  // Resolves true when the track played to the end, false when it is missing,
  // fails or is stopped.
  play(kind) {
    this.stop();
    const source = this.tracks[kind];
    if (!source) return Promise.resolve(false);

    return new Promise((resolve) => {
      const audio = new Audio(source);
      let settled = false;
      const finish = (completed) => {
        if (settled) return;
        settled = true;
        audio.onended = null;
        audio.onerror = null;
        if (this.audio === audio) this.audio = null;
        if (this.finish === finish) this.finish = null;
        resolve(completed);
      };

      this.audio = audio;
      this.finish = finish;
      audio.preload = "auto";
      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);
      audio.play().catch(() => finish(false));
    });
  }

  stop() {
    if (this.audio) {
      try {
        this.audio.pause();
        this.audio.currentTime = 0;
      } catch {
        // The element may not have loaded yet.
      }
      this.audio = null;
    }
    const finish = this.finish;
    this.finish = null;
    finish?.(false);
  }
}
