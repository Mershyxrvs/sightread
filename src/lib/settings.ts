import { DEFAULT_RANGES, midiOfName, type Clef, type ClefChoice, type Difficulty, type NoteRange } from './notes';

export type InputMode = 'tap' | 'piano' | 'mic';
export type Theme = 'light' | 'dark';

export interface Settings {
  version: 1;
  clef: ClefChoice;
  difficulty: Difficulty;
  noteCount: number;
  hideNoteName: boolean;
  showNoteHint: boolean;
  /** 1 strict … 10 max sensitive */
  sensitivity: number;
  inputMode: InputMode;
  /** Piano-key name labels (beginner aid); off by default so keys look real. */
  showKeyLabels: boolean;
  trebleRange: NoteRange;
  bassRange: NoteRange;
  theme: Theme;
  muted: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  version: 1,
  clef: 'treble',
  difficulty: 'beginner',
  noteCount: 50,
  hideNoteName: false,
  showNoteHint: true,
  sensitivity: 5,
  inputMode: 'tap',
  showKeyLabels: false,
  trebleRange: { ...DEFAULT_RANGES.treble },
  bassRange: { ...DEFAULT_RANGES.bass },
  theme: 'light',
  muted: false,
};

const SETTINGS_KEY = 'sightread.settings.v1';
const HISTORY_KEY = 'sightread.history.v1';

function isRange(v: unknown): v is NoteRange {
  if (!v || typeof v !== 'object') return false;
  const r = v as NoteRange;
  if (typeof r.min !== 'string' || typeof r.max !== 'string') return false;
  try {
    // Reject unparseable note names (e.g. corrupt/tampered localStorage) instead
    // of letting poolFor() throw later via midiOfName().
    return midiOfName(r.min) <= midiOfName(r.max);
  } catch {
    return false;
  }
}

export function sanitizeSettings(raw: unknown): Settings {
  const d = DEFAULT_SETTINGS;
  if (!raw || typeof raw !== 'object') return { ...d, trebleRange: { ...d.trebleRange }, bassRange: { ...d.bassRange } };
  const r = raw as Partial<Settings>;
  const clef: ClefChoice = r.clef === 'bass' || r.clef === 'both' || r.clef === 'treble' ? r.clef : d.clef;
  const difficulty: Difficulty = r.difficulty === 'advanced' ? 'advanced' : 'beginner';
  const noteCount = typeof r.noteCount === 'number' && Number.isFinite(r.noteCount)
    ? Math.min(100, Math.max(10, Math.round(r.noteCount))) : d.noteCount;
  const sensitivity = typeof r.sensitivity === 'number' && Number.isFinite(r.sensitivity)
    ? Math.min(10, Math.max(1, Math.round(r.sensitivity))) : d.sensitivity;
  const inputMode: InputMode = r.inputMode === 'piano' || r.inputMode === 'mic' ? r.inputMode : 'tap';
  return {
    version: 1,
    clef,
    difficulty,
    noteCount,
    hideNoteName: Boolean(r.hideNoteName),
    showNoteHint: r.showNoteHint === undefined ? d.showNoteHint : Boolean(r.showNoteHint),
    sensitivity,
    inputMode,
    showKeyLabels: r.showKeyLabels === undefined ? false : Boolean(r.showKeyLabels),
    trebleRange: isRange(r.trebleRange) ? r.trebleRange : { ...d.trebleRange },
    bassRange: isRange(r.bassRange) ? r.bassRange : { ...d.bassRange },
    theme: r.theme === 'dark' ? 'dark' : 'light',
    muted: Boolean(r.muted),
  };
}

export function loadSettings(storage: Pick<Storage, 'getItem'> = localStorage): Settings {
  try {
    const raw = storage.getItem(SETTINGS_KEY);
    return raw ? sanitizeSettings(JSON.parse(raw)) : sanitizeSettings(null);
  } catch {
    return sanitizeSettings(null);
  }
}

export function saveSettings(s: Settings, storage: Pick<Storage, 'setItem'> = localStorage): void {
  try { storage.setItem(SETTINGS_KEY, JSON.stringify(sanitizeSettings(s))); } catch { /* private mode */ }
}

// ---------- History ----------

export interface SessionRecord {
  id: string;
  date: string; // ISO
  inputMode: InputMode;
  clef: ClefChoice;
  difficulty: Difficulty;
  accuracy: number; // percent, per-attempt
  correctAttempts: number;
  totalAttempts: number;
  notesCompleted: number;
  notesTarget: number;
  bestStreak: number;
  avgResponseMs: number;
  totalMs: number;
  missed: Record<string, number>;
}

export function loadHistory(storage: Pick<Storage, 'getItem'> = localStorage): SessionRecord[] {
  try {
    const raw = storage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => x && typeof x === 'object' && typeof x.id === 'string') : [];
  } catch {
    return [];
  }
}

export function appendHistory(rec: SessionRecord, storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage): SessionRecord[] {
  const next = [rec, ...loadHistory(storage)].slice(0, 100);
  try { storage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}

export function clearHistory(storage: Pick<Storage, 'setItem'> = localStorage): void {
  try { storage.setItem(HISTORY_KEY, '[]'); } catch { /* ignore */ }
}

export type RangeMap = Record<Clef, NoteRange>;
export function rangesFromSettings(s: Settings): RangeMap {
  return { treble: s.trebleRange, bass: s.bassRange };
}
