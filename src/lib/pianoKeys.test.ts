import { describe, expect, it } from 'vitest';
import { generatePianoKeys, generateTwoOctaveKeys, octaveAnchorMidi, whiteCount } from './pianoKeys';

describe('generatePianoKeys', () => {
  it('treble default range G3–C5 has 11 whites and 7 blacks', () => {
    const keys = generatePianoKeys({ min: 'G3', max: 'C5' });
    expect(whiteCount(keys)).toBe(11);
    expect(keys.filter((k) => k.isBlack)).toHaveLength(7);
    expect(keys[0].label).toBe('G3');
    expect(keys[keys.length - 1].label).toBe('C5');
  });

  it('one octave C4–C5 inclusive has 8 whites and 5 blacks', () => {
    const keys = generatePianoKeys({ min: 'C4', max: 'C5' });
    expect(whiteCount(keys)).toBe(8);
    expect(keys.filter((k) => k.isBlack).map((k) => k.label)).toEqual(['C#4', 'D#4', 'F#4', 'G#4', 'A#4']);
  });

  it('never places a black key after E or B', () => {
    const keys = generatePianoKeys({ min: 'C2', max: 'C6' });
    const whites = keys.filter((k) => !k.isBlack);
    for (const black of keys.filter((k) => k.isBlack)) {
      const leftWhite = whites[black.whiteIndexBefore];
      expect(leftWhite, `${black.label} after ${leftWhite?.label}`).toBeTruthy();
      expect(leftWhite.label[0]).not.toBe('E');
      expect(leftWhite.label[0]).not.toBe('B');
      // the black key sits exactly one semitone above its left white neighbour
      expect(black.midi).toBe(leftWhite.midi + 1);
    }
  });

  it('keys are in strict pitch order with unique labels', () => {
    const keys = generatePianoKeys({ min: 'C3', max: 'C4' });
    for (let i = 1; i < keys.length; i++) expect(keys[i].midi).toBe(keys[i - 1].midi + 1);
    expect(new Set(keys.map((k) => k.label)).size).toBe(keys.length);
  });
});

describe('exact two-octave keyboard', () => {
  it('always has 24 semitone keys: 14 white + 10 black, C to B twice', () => {
    for (const start of [48, 60, 72]) {
      const keys = generateTwoOctaveKeys(start);
      expect(keys).toHaveLength(24);
      expect(whiteCount(keys)).toBe(14);
      expect(keys.filter((k) => k.isBlack)).toHaveLength(10);
      expect(keys[0].label[0]).toBe('C');
      expect(keys[23].label[0]).toBe('B');
      expect(keys[12].label[0]).toBe('C');
    }
  });

  it('anchors to the C of the target note octave (sharps included)', () => {
    expect(octaveAnchorMidi(61)).toBe(60); // C#4 -> C4
    expect(octaveAnchorMidi(59)).toBe(48); // B3 -> C3
    expect(octaveAnchorMidi(72)).toBe(72); // C5 -> C5
    const keys = generateTwoOctaveKeys(octaveAnchorMidi(61));
    expect(keys.some((k) => k.label === 'C#4')).toBe(true);
    expect(keys.some((k) => k.label === 'B4')).toBe(true);
    expect(keys.some((k) => k.label === 'C5')).toBe(true);
  });
});
