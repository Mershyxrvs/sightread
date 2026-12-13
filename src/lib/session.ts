import type { PracticeNote } from './notes';

export interface SessionStats {
  totalNotes: number;
  notesCompleted: number;
  correctAttempts: number;
  totalAttempts: number;
  streak: number;
  bestStreak: number;
  responseTimesMs: number[];
  missedByLabel: Record<string, number>;
  startedAt: number;
}

export function createStats(totalNotes: number, startedAt: number = Date.now()): SessionStats {
  return {
    totalNotes,
    notesCompleted: 0,
    correctAttempts: 0,
    totalAttempts: 0,
    streak: 0,
    bestStreak: 0,
    responseTimesMs: [],
    missedByLabel: {},
    startedAt,
  };
}

/**
 * Records one attempt at the current note.
 * Correct ⇒ completes the note (caller advances). Wrong ⇒ stays on the note (retry),
 * increments that note's missed count and resets the streak.
 */
export function recordAttempt(
  stats: SessionStats,
  note: PracticeNote,
  correct: boolean,
  responseMs: number,
): SessionStats {
  const totalAttempts = stats.totalAttempts + 1;
  if (correct) {
    const responseTimesMs = [...stats.responseTimesMs, Math.max(0, Math.round(responseMs))];
    // average is over completed-note response times; keep raw list for tests/transparency
    return {
      ...stats,
      totalAttempts,
      correctAttempts: stats.correctAttempts + 1,
      notesCompleted: stats.notesCompleted + 1,
      streak: stats.streak + 1,
      bestStreak: Math.max(stats.bestStreak, stats.streak + 1),
      responseTimesMs,
    };
  }
  return {
    ...stats,
    totalAttempts,
    streak: 0,
    missedByLabel: { ...stats.missedByLabel, [note.label]: (stats.missedByLabel[note.label] ?? 0) + 1 },
  };
}

export function recordSkip(stats: SessionStats, note: PracticeNote): SessionStats {
  return {
    ...stats,
    totalAttempts: stats.totalAttempts + 1,
    notesCompleted: stats.notesCompleted + 1,
    streak: 0,
    missedByLabel: { ...stats.missedByLabel, [note.label]: (stats.missedByLabel[note.label] ?? 0) + 1 },
  };
}

export function accuracy(stats: SessionStats): number {
  return stats.totalAttempts === 0 ? 0 : Math.round((stats.correctAttempts / stats.totalAttempts) * 100);
}

export function avgResponseMs(stats: SessionStats): number {
  if (stats.responseTimesMs.length === 0) return 0;
  return Math.round(stats.responseTimesMs.reduce((a, b) => a + b, 0) / stats.responseTimesMs.length);
}

export function topMissed(stats: SessionStats, limit = 5): Array<[string, number]> {
  return Object.entries(stats.missedByLabel)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit);
}
