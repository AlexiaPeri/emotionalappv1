import { getSharedAudioContext } from "./audio-context.js";

// Two soft notes when a timed session ends.
export function playSessionChime() {
  const context = getSharedAudioContext();
  if (!context) return;

  [660, 880].forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime + index * 0.16;
    oscillator.frequency.value = frequency;
    oscillator.type = "sine";
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.08, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.24);
  });
}

const INHALE_CHORD = [261.63, 329.63, 392];
const EXHALE_CHORD = [196, 246.94, 293.66];
const CHORD_LEVELS = [0.56, 0.28, 0.16];

// A soft chord that rises on the inhale and settles on the exhale.
export class BreathingTones {
  constructor() {
    this.nodes = [];
  }

  play(isInhale) {
    const context = getSharedAudioContext();
    if (!context) return;
    this.stop();

    const start = context.currentTime + 0.04;
    const end = start + 3.85;
    const masterGain = context.createGain();
    masterGain.gain.setValueAtTime(0.0001, start);
    masterGain.gain.exponentialRampToValueAtTime(0.12, start + 0.45);
    masterGain.gain.exponentialRampToValueAtTime(0.072, start + 1.55);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, end);
    masterGain.connect(context.destination);
    this.nodes.push(masterGain);

    (isInhale ? INHALE_CHORD : EXHALE_CHORD).forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const voiceGain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      voiceGain.gain.value = CHORD_LEVELS[index];
      oscillator.connect(voiceGain);
      voiceGain.connect(masterGain);
      oscillator.start(start);
      oscillator.stop(end + 0.02);
      this.nodes.push(voiceGain, oscillator);
    });
  }

  stop() {
    this.nodes.forEach((node) => {
      try {
        node.stop?.();
      } catch {
        // The oscillator may already have ended.
      }
      try {
        node.disconnect?.();
      } catch {
        // Already disconnected.
      }
    });
    this.nodes = [];
  }
}
