export type Clef = 'treble' | 'bass';
export type Difficulty = 'beginner' | 'advanced';
export type ClefChoice = Clef | 'both';

export interface NoteRange { min: string; max: string; }

export interface PracticeNote {
  /** unique per pitch+clef rendition e.g. "C#4@treble" */
  id: string;
  /** display label e.g. "C4", "F#4" */
  label: string;
  letter: 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
  sharp: boolean;
  octave: number;
  midi: number;
  clef: Clef;
  solfege: string;
  /** VexFlow key e.g. "c/4", "f#/4" */
  vexKey: string;
}

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
const NATURAL_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SOLFEGE: Record<string, string> = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Ti' };

export function parseNoteName(s: string): { letter: string; sharp: boolean; octave: number } {
  const m = /^([A-G])(#|♯)?(\d)$/.exec(s.trim());
  if (!m) throw new Error(`Invalid note name: ${s}`);
  return { letter: m[1], sharp: Boolean(m[2]), octave: Number(m[3]) };
}

export function midiOf(letter: string, sharp: boolean, octave: number): number {
  return 12 * (octave + 1) + NATURAL_PC[letter] + (sharp ? 1 : 0);
}

export function midiOfName(s: string): number {
  const p = parseNoteName(s);
  return midiOf(p.letter, p.sharp, p.octave);
}

/** Natural note names between C2 and C6 — for range dropdowns. */
export const RANGE_OPTIONS: string[] = (() => {
  const out: string[] = [];
  for (let octave = 2; octave <= 6; octave++)
    for (const l of LETTERS) out.push(`${l}${octave}`);
  return out;
})();

export const DEFAULT_RANGES: Record<Clef, NoteRange> = {
  treble: { min: 'G3', max: 'C5' },
  bass: { min: 'C3', max: 'C4' },
};

function makeNote(letter: string, sharp: boolean, octave: number, clef: Clef): PracticeNote {
  const name = sharp ? `${letter}#` : letter;
  return {
    id: `${name}${octave}@${clef}`,
    label: `${name}${octave}`,
    letter: letter as PracticeNote['letter'],
    sharp,
    octave,
    midi: midiOf(letter, sharp, octave),
    clef,
    solfege: SOLFEGE[letter],
    vexKey: `${letter.toLowerCase()}${sharp ? '#' : ''}/${octave}`,
  };
}

/** Every note (naturals, plus sharps when advanced) whose pitch lies in [min,max] for a clef. */
export function poolFor(clef: Clef, difficulty: Difficulty, range: NoteRange): PracticeNote[] {
  const lo = midiOfName(range.min);
  const hi = midiOfName(range.max);
  const out: PracticeNote[] = [];
  const names = difficulty === 'advanced'
    ? (['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const)
    : (LETTERS as readonly string[]);
  for (let midi = lo; midi <= hi; midi++) {
    const pc = ((midi % 12) + 12) % 12;
    // map pitch-class to a name in the active vocabulary
    const wanted = names.find((n) => {
      const sharp = n.includes('#');
      const letter = n[0];
      return NATURAL_PC[letter] + (sharp ? 1 : 0) === pc || (pc === 0 && n === 'C');
    });
    if (!wanted) continue;
    const letter = wanted[0];
    const sharp = wanted.includes('#');
    const octave = Math.floor(midi / 12) - 1;
    if (midiOf(letter, sharp, octave) !== midi) continue;
    out.push(makeNote(letter, sharp, octave, clef));
  }
  return out;
}

export function buildPool(clefChoice: ClefChoice, difficulty: Difficulty, ranges: Record<Clef, NoteRange>): PracticeNote[] {
  const pool: PracticeNote[] = [];
  if (clefChoice === 'treble' || clefChoice === 'both') pool.push(...poolFor('treble', difficulty, ranges.treble));
  if (clefChoice === 'bass' || clefChoice === 'both') pool.push(...poolFor('bass', difficulty, ranges.bass));
  return pool;
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Session sequence avoiding repeats of the same rendition within the last 3 notes (as reference). */
export function generateSession(pool: PracticeNote[], count: number, rand: () => number = Math.random): PracticeNote[] {
  if (pool.length === 0) return [];
  const out: PracticeNote[] = [];
  const recent: string[] = [];
  for (let i = 0; i < count; i++) {
    let candidates = pool.filter((n) => !recent.includes(n.id));
    if (candidates.length === 0) candidates = pool;
    const pick = candidates[Math.floor(rand() * candidates.length)];
    out.push(pick);
    recent.push(pick.id);
    if (recent.length > 3) recent.shift();
  }
  return out;
}

/** 3 distractors + target, shuffled. Distractors are distinct labels from the pool. */
export function makeOptions(target: PracticeNote, pool: PracticeNote[], rand: () => number = Math.random): PracticeNote[] {
  const others = shuffle(pool.filter((n) => n.label !== target.label), rand);
  const picked: PracticeNote[] = [];
  const seen = new Set<string>([target.label]);
  for (const o of others) {
    if (picked.length >= 3) break;
    if (!seen.has(o.label)) { seen.add(o.label); picked.push(o); }
  }
  return shuffle([target, ...picked], rand);
}

// ---------- Hints ----------

const TREBLE_LINES = ['Every', 'Good', 'Boy', 'Does', 'Fine'];
const TREBLE_SPACES = ['F', 'A', 'C', 'E'];
const BASS_LINES = ['Good', 'Boys', 'Do', 'Fine', 'Always'];
const BASS_SPACES = ['All', 'Cows', 'Eat', 'Grass'];

export interface NoteHint {
  /** e.g. "Line 2", "Ledger line below", "Space below staff" */
  position: string;
  /** mnemonic words for the staff line/space, e.g. ["Every","Good","Boy","Does","Fine"] */
  mnemonic: string[];
  /** index of the highlighted word in mnemonic, -1 for none */
  highlightIndex: number;
  landmark: string | null;
}

function diatonicIndex(letter: string, octave: number): number {
  return octave * 7 + LETTERS.indexOf(letter as never);
}

export function hintFor(note: PracticeNote): NoteHint {
  // diatonic steps above the bottom line: treble bottom line = E4, bass bottom line = G2
  const bottom = note.clef === 'treble' ? diatonicIndex('E', 4) : diatonicIndex('G', 2);
  const step = diatonicIndex(note.letter, note.octave) - bottom;
  const isLine = step % 2 === 0;
  let position: string;
  // steps descend: -1 space below, -2 ledger line, -3 ledger space, -4 2nd ledger line…
  if (step === -1) position = 'Space below staff';
  else if (step === -2) position = 'Ledger line below';
  else if (step === -3) position = 'Ledger space below';
  else if (step === -4) position = '2nd ledger line below';
  else if (step < -4) position = 'Ledger space below';
  else if (step >= 0 && step <= 8) position = isLine ? `Line ${step / 2 + 1}` : `Space ${Math.floor(step / 2) + 1}`;
  else if (step === 9) position = 'Space above staff';
  else if (step === 10) position = 'Ledger line above';
  else if (step === 11) position = 'Ledger space above';
  else position = 'Ledger line above';

  let mnemonic: string[] = [];
  let highlightIndex = -1;
  if (step >= 0 && step <= 8) {
    if (note.clef === 'treble') {
      mnemonic = isLine ? TREBLE_LINES : TREBLE_SPACES;
      highlightIndex = isLine ? step / 2 : Math.floor(step / 2);
    } else {
      mnemonic = isLine ? BASS_LINES : BASS_SPACES;
      highlightIndex = isLine ? step / 2 : Math.floor(step / 2);
    }
  } else if (step < 0) {
    // ledger/below notes in the reference carry position text but a short mnemonic cue from nearest space/line
    mnemonic = note.clef === 'treble' ? TREBLE_SPACES : BASS_SPACES;
    highlightIndex = -1;
  }

  let landmark: string | null = null;
  if ((note.clef === 'treble' && note.label === 'G4')) landmark = 'Treble G';
  if (note.clef === 'bass' && note.label === 'F3') landmark = 'Bass F';
  if (note.label === 'C4') landmark = 'Middle C';
  if (note.sharp) position = `${position} · sharp`;

  return { position, mnemonic, highlightIndex, landmark };
}
