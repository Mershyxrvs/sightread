import { describe, expect, it } from 'vitest';
import { VoteTracker, detectPitch, freqToMidi, gatesForSensitivity, midiToLabel } from './mic';

function sine(freq: number, seconds = 0.1, sampleRate = 44100, amp = 0.4): Float32Array {
  const n = Math.floor(seconds * sampleRate);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = amp * Math.sin((2 * Math.PI * freq * i) / sampleRate);
  return out;
}

describe('gatesForSensitivity', () => {
  it('strict (1) is stricter than sensitive (10)', () => {
    const strict = gatesForSensitivity(1);
    const sensitive = gatesForSensitivity(10);
    expect(strict.rmsGate).toBeGreaterThan(sensitive.rmsGate);
    expect(strict.clarityGate).toBeGreaterThan(sensitive.clarityGate);
    expect(strict.votesRequired).toBeGreaterThanOrEqual(sensitive.votesRequired);
  });
  it('clamps out-of-range input', () => {
    expect(gatesForSensitivity(0)).toEqual(gatesForSensitivity(1));
    expect(gatesForSensitivity(99)).toEqual(gatesForSensitivity(10));
  });
});

describe('detectPitch', () => {
  const gates = gatesForSensitivity(5);

  it('detects A4 (440 Hz) as midi 69', () => {
    const r = detectPitch(sine(440), 44100, gates);
    expect(r).not.toBeNull();
    expect(r!.midi).toBe(69);
    expect(midiToLabel(r!.midi)).toBe('A4');
  });

  it('detects C4 (261.6 Hz) as midi 60', () => {
    const r = detectPitch(sine(261.63), 44100, gates);
    expect(r!.midi).toBe(60);
  });

  it('rejects silence', () => {
    expect(detectPitch(new Float32Array(4096), 44100, gates)).toBeNull();
  });

  it('rejects pure noise at strict settings', () => {
    const noise = new Float32Array(4096);
    let seed = 7;
    for (let i = 0; i < noise.length; i++) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      noise[i] = (seed / 2147483648 - 0.5) * 0.8;
    }
    expect(detectPitch(noise, 44100, gatesForSensitivity(1))).toBeNull();
  });

  it('freq/midi helpers round-trip', () => {
    expect(freqToMidi(440)).toBe(69);
    expect(midiToLabel(69)).toBe('A4');
    expect(midiToLabel(61)).toBe('C#4');
    expect(midiToLabel(48)).toBe('C3');
  });
});

describe('VoteTracker', () => {
  it('needs the required consecutive votes before a verdict', () => {
    const t = new VoteTracker(3);
    expect(t.push(60)).toBeNull();
    expect(t.push(60)).toBeNull();
    expect(t.push(60)).toBe(60);
  });

  it('does not spam verdicts while the same pitch is held', () => {
    const t = new VoteTracker(2);
    t.push(64);
    expect(t.push(64)).toBe(64);
    expect(t.push(64)).toBeNull();
    expect(t.push(64)).toBeNull();
  });

  it('changing pitch restarts the count', () => {
    const t = new VoteTracker(3);
    t.push(60); t.push(60);
    expect(t.push(62)).toBeNull(); // restart
    t.push(62);
    expect(t.push(62)).toBe(62);
  });

  it('a null frame resets the streak', () => {
    const t = new VoteTracker(3);
    t.push(60); t.push(60);
    t.push(null);
    expect(t.push(60)).toBeNull();
  });

  it('after a verdict, a different pitch can verdict again', () => {
    const t = new VoteTracker(2);
    t.push(60);
    expect(t.push(60)).toBe(60);
    t.push(57);
    expect(t.push(57)).toBe(57);
  });
});
