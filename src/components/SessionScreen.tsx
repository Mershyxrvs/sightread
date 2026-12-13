import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { playCorrectSound, playNote, playWrongSound } from '../lib/audio';
import {
  buildPool,
  generateSession,
  hintFor,
  makeOptions,
  type PracticeNote,
} from '../lib/notes';
import {
  accuracy,
  avgResponseMs,
  createStats,
  recordAttempt,
  recordSkip,
  type SessionStats,
} from '../lib/session';
import { appendHistory, rangesFromSettings, type Settings } from '../lib/settings';
import type { SessionResult } from '../lib/sessionResult';
import Notation from './Notation';
import PianoKeyboard, { type PlayedKey } from './PianoKeyboard';
import MicPanel from './MicPanel';

type Feedback = { kind: 'correct' | 'wrong'; picked?: string } | null;

interface SessionScreenProps {
  settings: Settings;
  onSettingsChange: (s: Settings) => void;
  onComplete: (r: SessionResult) => void;
  onExit: () => void;
}

const VolumeOn = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5Z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.6 5.4a9 9 0 0 1 0 13.2" /></svg>);
const VolumeOff = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5Z" /><path d="m22 9-6 6m0-6 6 6" /></svg>);
const ResetIcon = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 2.6-6.3L3 8" /><path d="M3 3v5h5" /></svg>);
const EarIcon = () => (<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5Z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /></svg>);

/** Floating ♪ burst on a correct answer; mounted per correct answer, self-removes via key change. */
function NoteParticles() {
  const pieces = [
    { left: '38%', delay: 0, size: 26, char: '♪', color: 'var(--primary-ink)' },
    { left: '46%', delay: 90, size: 20, char: '♫', color: 'var(--good)' },
    { left: '54%', delay: 40, size: 24, char: '♪', color: 'var(--warn)' },
    { left: '50%', delay: 150, size: 17, char: '★', color: 'var(--primary-ink)' },
    { left: '43%', delay: 210, size: 18, char: '♩', color: 'var(--good)' },
    { left: '58%', delay: 180, size: 19, char: '♪', color: 'var(--warn)' },
  ];
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-16 top-0">
      {pieces.map((p, i) => (
        <span key={i} className="note-particle" style={{ left: p.left, animationDelay: `${p.delay}ms`, fontSize: p.size, color: p.color }}>{p.char}</span>
      ))}
    </span>
  );
}

export default function SessionScreen({ settings, onSettingsChange, onComplete, onExit }: SessionScreenProps) {
  const pool = useMemo(
    () => buildPool(settings.clef, settings.difficulty, rangesFromSettings(settings)),
    // pool is fixed for the life of a session mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const sequence = useMemo(() => generateSession(pool, settings.noteCount), [pool, settings.noteCount]);

  const [index, setIndex] = useState(0);
  const [stats, setStats] = useState<SessionStats>(() => createStats(settings.noteCount));
  const [tries, setTries] = useState(0); // wrong attempts on current note
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [resetNonce, setResetNonce] = useState(0);
  const noteStartRef = useRef(performance.now());
  const timersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);

  const note: PracticeNote | undefined = sequence[index];
  const options = useMemo(() => (note ? makeOptions(note, pool) : []), [note, pool]);
  const hint = useMemo(() => (note ? hintFor(note) : null), [note]);

  useEffect(() => {
    noteStartRef.current = performance.now();
    setFeedback(null);
    setTries(0);
  }, [index, resetNonce]);

  useEffect(() => () => { timersRef.current.forEach((t) => window.clearTimeout(t)); }, []);

  const finish = useCallback((finalStats: SessionStats) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const elapsed = Date.now() - finalStats.startedAt;
    appendHistory({
      id: `${finalStats.startedAt}-${Math.round(Math.random() * 1e9)}`,
      date: new Date().toISOString(),
      inputMode: settings.inputMode,
      clef: settings.clef,
      difficulty: settings.difficulty,
      accuracy: accuracy(finalStats),
      correctAttempts: finalStats.correctAttempts,
      totalAttempts: finalStats.totalAttempts,
      notesCompleted: finalStats.notesCompleted,
      notesTarget: finalStats.totalNotes,
      bestStreak: finalStats.bestStreak,
      avgResponseMs: avgResponseMs(finalStats),
      totalMs: elapsed,
      missed: finalStats.missedByLabel,
    });
    onComplete({ stats: finalStats, settings, totalMs: elapsed });
  }, [onComplete, settings]);

  const advance = useCallback((next: SessionStats) => {
    if (index + 1 >= sequence.length) {
      finish(next);
    } else {
      setStats(next);
      setIndex(index + 1);
    }
  }, [finish, index, sequence.length]);

  /** Central answer handler for tap + piano (mic uses onMicVerdict below). */
  const handleAnswer = useCallback((pickedLabel: string) => {
    if (!note || feedback?.kind === 'correct') return;
    const correct = pickedLabel === note.label;
    const responseMs = performance.now() - noteStartRef.current;
    if (correct) {
      const next = recordAttempt(stats, note, true, responseMs);
      setFeedback({ kind: 'correct', picked: pickedLabel });
      setBurstKey((k) => k + 1);
      try { navigator.vibrate?.(12); } catch { /* unsupported */ }
      if (!settings.muted) playCorrectSound();
      const t = window.setTimeout(() => advance(next), 800);
      timersRef.current.push(t);
    } else {
      const next = recordAttempt(stats, note, false, responseMs);
      setStats(next);
      setFeedback({ kind: 'wrong', picked: pickedLabel });
      setTries((n) => n + 1);
      if (!settings.muted) playWrongSound();
      const t = window.setTimeout(() => setFeedback(null), 700);
      timersRef.current.push(t);
      noteStartRef.current = performance.now();
    }
  }, [advance, feedback?.kind, note, settings.muted, stats]);

  const handleSkip = useCallback(() => {
    if (!note || feedback?.kind === 'correct') return;
    const next = recordSkip(stats, note);
    advance(next);
  }, [advance, feedback?.kind, note, stats]);

  const handleReset = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    finishedRef.current = false;
    setStats(createStats(settings.noteCount));
    setIndex(0);
    setResetNonce((n) => n + 1);
  }, [settings.noteCount]);

  const handlePianoKey = useCallback((key: PlayedKey) => {
    if (!settings.muted) playNote(key.midi);
    handleAnswer(key.label);
  }, [handleAnswer, settings.muted]);

  const hearNote = useCallback(() => {
    if (note && !settings.muted) playNote(note.midi, { durationMs: 1800, volume: 0.55 });
  }, [note, settings.muted]);

  if (!note) {
    return (
      <div className="glass glass-strong pop-in mx-auto max-w-[560px] p-8 text-center">
        <p className="font-bold">No notes in the selected range — widen the range on Home.</p>
        <button type="button" className="btn-glass mt-5" onClick={onExit}>← Settings</button>
      </div>
    );
  }

  const dark = settings.theme === 'dark';
  const noteColor = feedback?.kind === 'correct' ? (dark ? '#2fe0a8' : '#0da678')
    : feedback?.kind === 'wrong' ? (dark ? '#ff8a80' : '#d9534f')
    : undefined;
  const progressPct = Math.round((stats.notesCompleted / Math.max(1, settings.noteCount)) * 100);
  const avg = avgResponseMs(stats);
  const showName = !settings.hideNoteName && settings.inputMode === 'mic';

  return (
    <div className="pop-in mx-auto flex w-full max-w-[1240px] flex-col gap-4">
      {/* header */}
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-[22px] font-black tracking-tight" style={{ color: 'var(--ink)' }}>Practice Session</h1>
        <div className="flex items-center gap-2">
          <button type="button" className="btn-glass !min-h-11 px-4 text-sm" onClick={handleReset} aria-label="Reset session">
            <ResetIcon /> Reset
          </button>
          <button
            type="button" className="icon-btn" aria-label={settings.muted ? 'Unmute sounds' : 'Mute sounds'} aria-pressed={settings.muted}
            onClick={() => { const muted = !settings.muted; onSettingsChange({ ...settings, muted }); if (muted) { /* will silence subsequent */ } }}
          >
            {settings.muted ? <VolumeOff /> : <VolumeOn />}
          </button>
        </div>
      </div>

      {/* progress + HUD */}
      <div>
        <div className="flex items-center justify-between text-sm font-bold" style={{ color: 'var(--ink-soft)' }}>
          <span>Progress</span>
          <span>{stats.notesCompleted} / {sequence.length}</span>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full" style={{ background: 'var(--seg-bg)', border: '1px solid var(--glass-border)' }} role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100} aria-label="Session progress">
          <div className="h-full rounded-full transition-all duration-500 ease-out" style={{ width: `${progressPct}%`, background: 'var(--primary-grad)' }} />
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2" aria-label="Session statistics">
          {[
            { value: `${accuracy(stats)}%`, label: 'Accuracy', color: 'var(--primary-ink)' },
            { value: String(stats.correctAttempts), label: 'Correct', color: 'var(--good)' },
            { value: String(stats.streak), label: 'Streak', color: 'var(--warn)' },
            { value: avg > 0 ? `${(avg / 1000).toFixed(1)}s` : '—', label: 'Avg Time', color: 'var(--ink-soft)' },
          ].map((s) => (
            <div key={s.label}
              className={`glass px-2 py-3 text-center${s.label === 'Streak' && stats.streak >= 3 && (stats.streak === 3 || stats.streak % 5 === 0) ? ' streak-pulse' : ''}`}
              style={{ borderRadius: 22 }}>
              <div className="text-xl font-black leading-none" style={{ color: s.color }}>{s.value}</div>
              <div className="mt-1 text-[11px] font-bold uppercase tracking-wide" style={{ color: 'var(--muted)' }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[1.12fr_0.88fr] [&>*]:min-w-0">
      {/* staff card */}
      <section className="glass glass-strong p-5 sm:p-6" aria-label="Staff">
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-extrabold uppercase tracking-[0.18em]" style={{ color: 'var(--muted)' }}>
            <span aria-hidden="true" className="mr-1.5 text-base">{note.clef === 'treble' ? '𝄞' : '𝄢'}</span>
            {note.clef} clef
          </p>
          {tries > 0 && (
            <span className="glass-chip px-3 py-1 text-xs font-extrabold" style={{ color: 'var(--bad)', borderColor: 'var(--bad)' }} role="status">
              Try {tries + 1}
            </span>
          )}
        </div>
        <div className="relative">
          <div className={feedback?.kind === 'correct' ? 'note-pop' : undefined}>
            <Notation note={note} color={noteColor} ariaLabel={`Musical note on the ${note.clef} clef`} />
          </div>
          {feedback?.kind === 'correct' && <NoteParticles key={burstKey} />}
        </div>
        {settings.showNoteHint && hint && (
          <div className="mt-1 text-center" aria-label={`Hint: ${hint.position}`}>
            <p className="text-[12px] font-extrabold uppercase tracking-[0.16em]" style={{ color: 'var(--muted)' }}>{hint.position}</p>
            {hint.mnemonic.length > 0 && hint.highlightIndex >= 0 && (
              <p className="mt-1 text-[15px] font-semibold" style={{ color: 'var(--ink-soft)' }}>
                {hint.mnemonic.map((w, i) => (
                  <span key={i}>
                    {i > 0 ? ' ' : ''}
                    <span className="mx-0.5" style={i === hint.highlightIndex ? { color: 'var(--primary-ink)', fontWeight: 800 } : undefined}>{w}</span>
                  </span>
                ))}
              </p>
            )}
            {hint.landmark && (
              <span className="glass-chip mt-2 inline-block px-3 py-1 text-xs font-extrabold" style={{ color: 'var(--primary-ink)' }}>★ {hint.landmark}</span>
            )}
          </div>
        )}
        {showName && (
          <p className="mt-2 text-center text-3xl font-black" style={{ color: 'var(--ink)' }} aria-hidden="true">
            {note.label.replace('#', '♯')} <span className="text-lg font-bold" style={{ color: 'var(--muted)' }}>({note.solfege})</span>
          </p>
        )}
        <div className="mt-3 flex items-center justify-center gap-3">
          <button type="button" className="btn-glass !min-h-11 px-4 text-sm" onClick={hearNote} aria-label="Hear this note">
            <EarIcon /> Hear note
          </button>
          <button type="button" className="btn-glass !min-h-11 px-4 text-sm" onClick={handleSkip} aria-label="Skip this note">
            Skip →
          </button>
        </div>
        <p className="sr-only" role="status" aria-live="polite">
          {feedback?.kind === 'correct' ? 'Correct!' : feedback?.kind === 'wrong' ? (feedback.picked ? `Not ${feedback.picked}. Try again.` : 'Not that note. Try again.') : ''}
        </p>
      </section>

      {/* mode-specific answer area */}
      {settings.inputMode === 'tap' && (
        <section className="glass p-5" aria-label="Choose the note">
          <p className="mb-3 text-center text-sm font-bold" style={{ color: 'var(--ink-soft)' }}>Which note is shown on the staff?</p>
          <div className="grid grid-cols-2 gap-3">
            {options.map((o) => {
              const isPickedWrong = feedback?.kind === 'wrong' && feedback.picked === o.label;
              const isCorrectPick = feedback?.kind === 'correct' && feedback.picked === o.label;
              return (
                <button
                  key={o.id}
                  type="button"
                  disabled={feedback?.kind === 'correct'}
                  onClick={() => handleAnswer(o.label)}
                  aria-label={`Note ${o.label.replace('#', 'sharp ')}, ${o.solfege}`}
                  className={`min-h-[68px] rounded-[22px] border-2 px-3 py-3 text-center transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98]${isPickedWrong ? ' shake' : ''}`}
                  style={{
                    background: isCorrectPick ? 'var(--primary-grad)' : 'var(--glass-bg-strong)',
                    borderColor: isCorrectPick ? 'transparent' : isPickedWrong ? 'var(--bad)' : 'var(--glass-edge)',
                    color: isCorrectPick ? '#fff' : 'var(--ink)',
                    boxShadow: isPickedWrong ? '0 0 0 3px rgba(217,83,79,0.25)' : undefined,
                  }}
                >
                  <span className="block text-[22px] font-black leading-none">{o.label.replace('#', '♯')}</span>
                  <span className="mt-1 block text-[12px] font-bold" style={{ color: isCorrectPick ? '#fff' : 'var(--muted)' }}>{o.solfege}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {settings.inputMode === 'piano' && (
        <PianoKeyboard
          clef={note.clef}
          range={rangesFromSettings(settings)[note.clef]}
          difficulty={settings.difficulty}
          muted={settings.muted}
          showLabels={settings.showKeyLabels}
          targetLabel={note.label}
          wrongLabel={feedback?.kind === 'wrong' ? feedback.picked : undefined}
          correctLabel={feedback?.kind === 'correct' ? feedback.picked : undefined}
          disabled={feedback?.kind === 'correct'}
          onKey={handlePianoKey}
        />
      )}

      {settings.inputMode === 'mic' && (
        <MicPanel
          target={note}
          sensitivity={settings.sensitivity}
          muted={settings.muted}
          onVerdict={(correct) => {
            if (correct) handleAnswer(note.label);
            else {
              // wrong pitch: nudge only (no attempt recorded as option pick in reference flow;
              // we record it so accuracy reflects mic attempts)
              const responseMs = performance.now() - noteStartRef.current;
              const next = recordAttempt(stats, note, false, responseMs);
              setStats(next);
              setTries((n) => n + 1);
              setFeedback({ kind: 'wrong' });
              if (!settings.muted) playWrongSound();
              const t = window.setTimeout(() => setFeedback(null), 700);
              timersRef.current.push(t);
              noteStartRef.current = performance.now();
            }
          }}
          onSwitchToTap={() => onSettingsChange({ ...settings, inputMode: 'tap' })}
        />
      )}
      </div>
    </div>
  );
}
