/** Tiny WebAudio synth: piano-ish tones + feedback sounds. No audio files. */

let ctx: AudioContext | null = null;

function ensureCtx(): AudioContext | null {
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Piano-ish tone: fundamental + decaying harmonics through a lowpass. */
export function playNote(midi: number, opts: { durationMs?: number; volume?: number } = {}): void {
  const ac = ensureCtx();
  if (!ac) return;
  const dur = (opts.durationMs ?? 1400) / 1000;
  const vol = opts.volume ?? 0.5;
  const now = ac.currentTime;
  const freq = midiToFreq(midi);
  const master = ac.createGain();
  master.gain.setValueAtTime(0, now);
  master.gain.linearRampToValueAtTime(vol, now + 0.008);
  master.gain.exponentialRampToValueAtTime(0.001, now + dur);
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(6000, freq * 8), now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.5), now + dur);
  master.connect(filter).connect(ac.destination);

  const partials: Array<[number, number]> = [
    [1, 1],
    [2, 0.55],
    [3, 0.3],
    [4, 0.16],
    [5, 0.08],
  ];
  for (const [mult, amp] of partials) {
    const osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq * mult;
    const g = ac.createGain();
    g.gain.setValueAtTime(amp, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur * (mult === 1 ? 1 : 0.55));
    osc.connect(g).connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }
}

function tone(freq: number, startOffset: number, durMs: number, type: OscillatorType, vol: number): void {
  const ac = ensureCtx();
  if (!ac) return;
  const now = ac.currentTime + startOffset;
  const osc = ac.createOscillator();
  osc.type = type;
  osc.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(vol, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, now + durMs / 1000);
  osc.connect(g).connect(ac.destination);
  osc.start(now);
  osc.stop(now + durMs / 1000 + 0.05);
}

export function playCorrectSound(): void {
  tone(523.25, 0, 320, 'sine', 0.22);
  tone(659.25, 0.07, 380, 'sine', 0.2);
}

export function playWrongSound(): void {
  tone(174.61, 0, 240, 'triangle', 0.2);
  tone(146.83, 0.06, 260, 'triangle', 0.16);
}

export function playClickSound(): void {
  tone(880, 0, 90, 'sine', 0.08);
}
