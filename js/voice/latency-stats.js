// Delay between the end of the user's sentence and the first sound of the
// repetition. Shown with ?debug=voice and by emergeVoiceStats() in the console.

const MAX_SAMPLES = 300;

export class LatencyStats {
  constructor() {
    this.samples = [];
    this.fallbacks = 0;
  }

  record(milliseconds, preparedEarly) {
    const sample = { ms: Math.round(milliseconds), preparedEarly: Boolean(preparedEarly) };
    this.samples.push(sample);
    if (this.samples.length > MAX_SAMPLES) this.samples.shift();
    return sample;
  }

  recordFallback() {
    this.fallbacks += 1;
  }

  get last() {
    return this.samples[this.samples.length - 1] || null;
  }

  summary() {
    const values = this.samples.map((sample) => sample.ms).sort((a, b) => a - b);
    if (!values.length) return { turns: 0, fallbacks: this.fallbacks };
    const pick = (ratio) => values[Math.min(values.length - 1, Math.floor(values.length * ratio))];
    return {
      turns: values.length,
      firstMs: this.samples[0].ms,
      medianMs: pick(0.5),
      p90Ms: pick(0.9),
      maxMs: values[values.length - 1],
      preparedEarly: this.samples.filter((sample) => sample.preparedEarly).length,
      fallbacks: this.fallbacks,
    };
  }
}
