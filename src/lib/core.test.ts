import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RANGES,
  buildPool,
  generateSession,
  hintFor,
  makeOptions,
  poolFor,
} from './notes';
import {
  DEFAULT_SETTINGS,
  appendHistory,
  loadHistory,
  loadSettings,
  sanitizeSettings,
  saveSettings,
  type SessionRecord,
} from './settings';
import { accuracy, createStats, recordAttempt, recordSkip, topMissed } from './session';

function memStorage(initial: Record<string, string> = {}) {
  const m = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, v); },
    _map: m,
  };
}

describe('note pools', () => {
  it('beginner treble default pool is naturals G3..C5', () => {
    const pool = poolFor('treble', 'beginner', DEFAULT_RANGES.treble);
    expect(pool.length).toBeGreaterThan(0);
    expect(pool.every((n) => !n.sharp)).toBe(true);
    expect(pool[0].label).toBe('G3');
    expect(pool[pool.length - 1].label).toBe('C5');
    expect(pool.map((n) => n.label)).toContain('C4');
  });

  it('advanced pool adds sharps inside the range only', () => {
    const pool = poolFor('treble', 'advanced', { min: 'C4', max: 'C5' });
    const labels = pool.map((n) => n.label);
    expect(labels).toContain('F#4');
    expect(labels).toContain('C#4');
    expect(labels).not.toContain('F#5');
    expect(pool.every((n) => n.midi >= 60 && n.midi <= 72)).toBe(true);
  });

  it('both-clef pool is the union and each note carries its clef', () => {
    const pool = buildPool('both', 'beginner', DEFAULT_RANGES);
    expect(pool.some((n) => n.clef === 'treble')).toBe(true);
    expect(pool.some((n) => n.clef === 'bass')).toBe(true);
  });

  it('session generation has requested length and no repeat within last 3', () => {
    const pool = buildPool('treble', 'beginner', DEFAULT_RANGES);
    let seed = 42;
    const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const seq = generateSession(pool, 50, rand);
    expect(seq).toHaveLength(50);
    for (let i = 1; i < seq.length; i++) {
      const window = seq.slice(Math.max(0, i - 3), i).map((n) => n.id);
      expect(window).not.toContain(seq[i].id);
    }
  });

  it('options contain the target exactly once plus 3 distinct distractors', () => {
    const pool = buildPool('treble', 'beginner', DEFAULT_RANGES);
    const target = pool[3];
    const opts = makeOptions(target, pool);
    expect(opts).toHaveLength(4);
    expect(opts.filter((o) => o.label === target.label)).toHaveLength(1);
    expect(new Set(opts.map((o) => o.label)).size).toBe(4);
  });
});

describe('hints', () => {
  it('treble G4 is line 2 with Treble G landmark', () => {
    const pool = poolFor('treble', 'beginner', { min: 'C4', max: 'C5' });
    const g4 = pool.find((n) => n.label === 'G4')!;
    const h = hintFor(g4);
    expect(h.position).toBe('Line 2');
    expect(h.landmark).toBe('Treble G');
    expect(h.mnemonic[h.highlightIndex]).toBe('Good');
  });

  it('middle C reads as ledger line below in treble, ledger line above in bass', () => {
    const treble = poolFor('treble', 'beginner', { min: 'C3', max: 'C4' }).find((n) => n.label === 'C4')!;
    expect(hintFor(treble).position).toBe('Ledger line below');
    const bassC4 = poolFor('bass', 'beginner', { min: 'C3', max: 'C4' }).find((n) => n.label === 'C4')!;
    expect(hintFor(bassC4).position).toBe('Ledger line above');
  });

  it('middle C carries the Middle C landmark in both clefs', () => {
    for (const clef of ['treble', 'bass'] as const) {
      const pool = poolFor(clef, 'beginner', { min: 'C3', max: 'C4' });
      const c4 = pool.find((n) => n.label === 'C4')!;
      expect(hintFor(c4).landmark).toBe('Middle C');
    }
  });
});

describe('settings persistence', () => {
  it('defaults load from empty storage', () => {
    expect(loadSettings(memStorage())).toEqual(sanitizeSettings(null));
    expect(DEFAULT_SETTINGS.inputMode).toBe('tap');
    expect(DEFAULT_SETTINGS.showKeyLabels).toBe(false);
    expect(DEFAULT_SETTINGS.trebleRange).toEqual({ min: 'G3', max: 'C5' });
    expect(DEFAULT_SETTINGS.bassRange).toEqual({ min: 'C3', max: 'C4' });
  });

  it('round-trips and clamps out-of-range values', () => {
    const s = memStorage();
    saveSettings({ ...DEFAULT_SETTINGS, noteCount: 999, sensitivity: -3, clef: 'both' }, s);
    const loaded = loadSettings(s);
    expect(loaded.noteCount).toBe(100);
    expect(loaded.sensitivity).toBe(1);
    expect(loaded.clef).toBe('both');
  });

  it('corrupt stored JSON falls back to defaults', () => {
    const s = memStorage({ 'sightread.settings.v1': '{not json' });
    expect(loadSettings(s).clef).toBe('treble');
  });

  it('history appends newest-first and survives reload; clear works', () => {
    const s = memStorage();
    const rec = (id: string): SessionRecord => ({
      id, date: new Date().toISOString(), inputMode: 'tap', clef: 'treble', difficulty: 'beginner',
      accuracy: 80, correctAttempts: 8, totalAttempts: 10, notesCompleted: 10, notesTarget: 10,
      bestStreak: 4, avgResponseMs: 1200, totalMs: 30000, missed: {},
    });
    appendHistory(rec('a'), s);
    appendHistory(rec('b'), s);
    expect(loadHistory(s).map((r) => r.id)).toEqual(['b', 'a']);
    s.setItem('sightread.history.v1', '[]');
    expect(loadHistory(s)).toEqual([]);
  });
});

describe('session stats', () => {
  it('wrong attempts stay on the note: completed unchanged, missed counted, streak reset', () => {
    const pool = poolFor('treble', 'beginner', DEFAULT_RANGES.treble);
    const note = pool[0];
    let stats = createStats(10, 0);
    stats = recordAttempt(stats, note, true, 900);
    expect(stats.notesCompleted).toBe(1);
    expect(stats.streak).toBe(1);
    stats = recordAttempt(stats, note, false, 500);
    stats = recordAttempt(stats, note, false, 400);
    expect(stats.notesCompleted).toBe(1);
    expect(stats.totalAttempts).toBe(3);
    expect(stats.streak).toBe(0);
    expect(stats.missedByLabel[note.label]).toBe(2);
    expect(accuracy(stats)).toBe(33);
  });

  it('skip completes the note as missed and counts as an attempt against accuracy', () => {
    const pool = poolFor('treble', 'beginner', DEFAULT_RANGES.treble);
    let stats = createStats(10, 0);
    stats = recordSkip(stats, pool[1]);
    expect(stats.notesCompleted).toBe(1);
    expect(stats.correctAttempts).toBe(0);
    expect(accuracy(stats)).toBe(0);
    expect(topMissed(stats)[0]).toEqual([pool[1].label, 1]);
  });

  it('best streak tracks the longest run', () => {
    const pool = poolFor('treble', 'beginner', DEFAULT_RANGES.treble);
    let stats = createStats(10, 0);
    for (let i = 0; i < 3; i++) stats = recordAttempt(stats, pool[i], true, 100);
    stats = recordAttempt(stats, pool[3], false, 100);
    stats = recordAttempt(stats, pool[3], true, 100);
    expect(stats.bestStreak).toBe(3);
    expect(stats.streak).toBe(1);
  });
});
