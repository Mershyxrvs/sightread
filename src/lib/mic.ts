/** Pitch detection: autocorrelation + signal gates + multi-vote confirmation. Pure & testable. */

export interface PitchResult {
  freq: number;
  midi: number;
  /** normalized autocorrelation peak 0..1 */
  clarity: number;
  rms: number;
}

export interface MicGates {
  rmsGate: number;
  clarityGate: number;
  votesRequired: number;
}

/** sensitivity 1 (strict) .. 10 (max). Stricter = higher gates, more agreeing votes. */
export function gatesForSensitivity(sensitivity: number): MicGates {
  const s = Math.min(10, Math.max(1, Math.round(sensitivity)));
  // interpolate: rms 0.030 -> 0.004, clarity 0.92 -> 0.78, votes 5 -> 3
  const t = (s - 1) / 9;
  return {
    rmsGate: 0.03 + (0.004 - 0.03) * t,
    clarityGate: 0.92 + (0.78 - 0.92) * t,
    votesRequired: Math.round(5 - 2 * t),
  };
}

export function freqToMidi(freq: number): number {
  return Math.round(69 + 12 * Math.log2(freq / 440));
}

export function midiToLabel(midi: number): string {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const name = names[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return `${name}${octave}`;
}

/**
 * Autocorrelation pitch detection over a mono time-domain frame.
 * Returns null for silence / unvoiced frames.
 */
export function detectPitch(samples: Float32Array, sampleRate: number, gates: MicGates): PitchResult | null {
  const n = samples.length;
  if (n < 64) return null;

  let sumSq = 0;
  for (let i = 0; i < n; i++) sumSq += samples[i] * samples[i];
  const rms = Math.sqrt(sumSq / n);
  if (rms < gates.rmsGate) return null;

  const minFreq = 50;
  const maxFreq = 1400;
  const minLag = Math.floor(sampleRate / maxFreq);
  const maxLag = Math.min(n - 1, Math.ceil(sampleRate / minFreq));
  if (maxLag <= minLag) return null;

  // normalized autocorrelation (only the lag search band)
  let bestLag = -1;
  let bestCorr = -1;
  const corr = new Float32Array(maxLag + 1);
  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0;
    const len = n - lag;
    for (let i = 0; i < len; i++) sum += samples[i] * samples[i + lag];
    // normalize by zero-lag energy of the overlapped window
    let e1 = 0, e2 = 0;
    for (let i = 0; i < len; i++) { e1 += samples[i] * samples[i]; e2 += samples[i + lag] * samples[i + lag]; }
    const denom = Math.sqrt(e1 * e2);
    const c = denom > 0 ? sum / denom : 0;
    corr[lag] = c;
    if (c > bestCorr) { bestCorr = c; bestLag = lag; }
  }
  if (bestLag < 0 || bestCorr < gates.clarityGate) return null;

  // Sub-harmonic guard: correlation also peaks at multiples of the true period.
  // Prefer the FIRST strong local peak at >=90% of the global max — that is the true period.
  const strongEnough = bestCorr * 0.9;
  for (let lag = Math.max(minLag, 1); lag <= maxLag; lag++) {
    if (corr[lag] >= strongEnough && corr[lag] >= corr[lag - 1] && (lag === maxLag || corr[lag] >= corr[lag + 1])) {
      bestLag = lag;
      bestCorr = corr[lag];
      break;
    }
  }
  if (bestCorr < gates.clarityGate) return null;

  // parabolic interpolation around the peak for a finer freq estimate
  let shift = 0;
  if (bestLag > minLag && bestLag < maxLag) {
    const a = corr[bestLag - 1], b = corr[bestLag], c2 = corr[bestLag + 1];
    const denom = a - 2 * b + c2;
    if (denom !== 0) shift = 0.5 * (a - c2) / denom;
  }
  const freq = sampleRate / (bestLag + shift);
  return { freq, midi: freqToMidi(freq), clarity: bestCorr, rms };
}

/** Cumulative RMS helper (also surfaced in diagnostics). */
export function frameRms(samples: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / samples.length);
}

/**
 * Vote tracker: a pitch is "stable" once `votesRequired` consecutive frames agree.
 * After a stable verdict, further identical frames are ignored until the pitch changes
 * (prevents verdict spam while a note is held).
 */
export class VoteTracker {
  private current: number | null = null;
  private count = 0;
  private lockoutMidi: number | null = null;

  private readonly votesRequired: number;
  constructor(votesRequired: number) { this.votesRequired = votesRequired; }

  reset(): void {
    this.current = null;
    this.count = 0;
    this.lockoutMidi = null;
  }

  push(midi: number | null): number | null {
    if (midi === null) {
      this.current = null;
      this.count = 0;
      this.lockoutMidi = null;
      return null;
    }
    if (this.lockoutMidi === midi) return null;
    if (this.lockoutMidi !== null && midi !== this.lockoutMidi) this.lockoutMidi = null;
    if (midi === this.current) this.count++;
    else { this.current = midi; this.count = 1; }
    if (this.count >= this.votesRequired) {
      this.lockoutMidi = midi;
      this.count = 0;
      return midi;
    }
    return null;
  }

  get votes(): number { return this.count; }
  get candidate(): number | null { return this.current; }
}
