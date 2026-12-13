import { midiOfName, type NoteRange } from './notes';

export interface PianoKeyDef {
  label: string; // e.g. "F#4"
  midi: number;
  isBlack: boolean;
  /** for black keys: index of the white key immediately to its left */
  whiteIndexBefore: number;
}

const SEMITONE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/**
 * Chromatic key layout for a range: naturals are whites, sharps are blacks
 * centred on the boundary after `whiteIndexBefore`. No black key ever follows
 * E or B (there is no semitone between E–F or B–C).
 */
export function generatePianoKeys(range: NoteRange): PianoKeyDef[] {
  return generatePianoKeysForMidi(midiOfName(range.min), midiOfName(range.max));
}

/** Exactly two chromatic octaves (24 semitones) starting at a C `startMidi` (C..B, C..B). */
export function generateTwoOctaveKeys(startMidi: number): PianoKeyDef[] {
  return generatePianoKeysForMidi(startMidi, startMidi + 23);
}

/** C midi of the octave containing `midi` — the anchor for a two-octave span. */
export function octaveAnchorMidi(midi: number): number {
  return midi - (((midi % 12) + 12) % 12);
}

export function generatePianoKeysForMidi(lo: number, hi: number): PianoKeyDef[] {
  const keys: PianoKeyDef[] = [];
  let whiteCount = 0;
  for (let midi = lo; midi <= hi; midi++) {
    const pc = ((midi % 12) + 12) % 12;
    const name = SEMITONE_NAMES[pc];
    const octave = Math.floor(midi / 12) - 1;
    const isBlack = name.includes('#');
    keys.push({
      label: `${name}${octave}`,
      midi,
      isBlack,
      whiteIndexBefore: isBlack ? whiteCount - 1 : whiteCount,
    });
    if (!isBlack) whiteCount++;
  }
  return keys;
}

export function whiteCount(keys: PianoKeyDef[]): number {
  return keys.filter((k) => !k.isBlack).length;
}
