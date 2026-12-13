import { useEffect, useMemo, useState } from 'react';
import { accuracy, avgResponseMs, topMissed } from '../lib/session';
import type { SessionResult } from '../lib/sessionResult';
import { generateShareCard } from '../lib/shareCard';

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Animated number count-up (instant under reduced-motion). */
function useCountUp(target: number, durationMs = 900): number {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0));
  useEffect(() => {
    if (prefersReducedMotion()) { setValue(target); return; }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);
  return value;
}

/** One-shot falling music-note confetti on session finish. */
function ConfettiBurst() {
  const [show, setShow] = useState(() => !prefersReducedMotion());
  const pieces = useMemo(() => {
    const chars = ['♪', '♫', '★', '●', '♪'];
    const colors = ['#36D7F7', '#7FE9FB', '#F9D976', '#F6CFC4', '#178a6c'];
    return Array.from({ length: 38 }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 450,
      duration: 2400 + Math.random() * 1100,
      size: 14 + Math.random() * 14,
      char: chars[i % chars.length],
      color: colors[i % colors.length],
    }));
  }, []);
  useEffect(() => {
    if (!show) return;
    const t = window.setTimeout(() => setShow(false), 3800);
    return () => window.clearTimeout(t);
  }, [show]);
  if (!show) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((p, i) => (
        <span key={i} className="confetti-piece" style={{
          left: `${p.left}%`, fontSize: p.size, color: p.color,
          animationDelay: `${p.delay}ms`, animationDuration: `${p.duration}ms`,
        }}>{p.char}</span>
      ))}
    </div>
  );
}
interface SummaryScreenProps {
  result: SessionResult;
  onPlayAgain: () => void;
  onSettings: () => void;
}

function formatDuration(ms: number): string {
  const totalSec = Math.round(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function clefWords(clef: string): string {
  return clef === 'both' ? 'Treble & Bass' : clef === 'treble' ? 'Treble' : 'Bass';
}

function modeWords(mode: string): string {
  return mode === 'tap' ? 'Tap' : mode === 'piano' ? 'Piano keys' : 'Microphone';
}

export function buildShareText(result: SessionResult): string {
  const { stats, settings } = result;
  const acc = accuracy(stats);
  const avg = avgResponseMs(stats);
  const emoji = acc >= 90 ? '🌟' : acc >= 70 ? '🌿' : '🌱';
  const missed = topMissed(stats, 5).map(([label]) => label).join(', ');
  let text =
    `${emoji} SightRead Practice Result\n` +
    `${clefWords(settings.clef)} · ${settings.difficulty === 'beginner' ? 'Beginner' : 'Advanced'} · ${stats.totalNotes} notes (${modeWords(settings.inputMode)})\n\n` +
    `Accuracy: ${acc}%\n` +
    `Correct: ${stats.correctAttempts}/${stats.totalAttempts}\n` +
    `Best streak: ${stats.bestStreak}\n` +
    `Avg response: ${avg > 0 ? `${(avg / 1000).toFixed(1)}s` : '—'}\n` +
    `Total time: ${formatDuration(result.totalMs)}`;
  if (missed) text += `\nNeeds more practice: ${missed}`;
  return text;
}

const ShareIcon = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V3m0 0L8 7m4-4 4 4" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>);
const DownloadIcon = () => (<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m0 0 4-4m-4 4-4-4" /><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /></svg>);

type ShareState = 'idle' | 'shared' | 'downloaded' | 'copied' | 'failed';

export default function SummaryScreen({ result, onPlayAgain, onSettings }: SummaryScreenProps) {
  const { stats, settings } = result;
  const [shareState, setShareState] = useState<ShareState>('idle');
  const missed = useMemo(() => topMissed(stats, 5), [stats]);
  const maxMissed = missed.length ? missed[0][1] : 1;
  const acc = accuracy(stats);
  const avg = avgResponseMs(stats);
  const encouragement = acc >= 90 ? 'Outstanding — your reading is flying!' : acc >= 70 ? 'Great work — those notes are sticking!' : 'Good effort — every session builds the skill!';
  const shownAcc = useCountUp(acc);
  const shownStreak = useCountUp(stats.bestStreak, 1100);
  const settingsLine = `${clefWords(settings.clef)} · ${settings.difficulty === 'beginner' ? 'Beginner' : 'Advanced'} · ${stats.totalNotes} notes · ${modeWords(settings.inputMode)}`;

  const makeCardBlob = () =>
    generateShareCard({
      accuracyPct: acc,
      correctAttempts: stats.correctAttempts,
      totalAttempts: stats.totalAttempts,
      bestStreak: stats.bestStreak,
      avgResponseMs: avg,
      totalMs: result.totalMs,
      settingsLine,
      missed,
      dateLabel: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
    });

  const downloadBlob = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sightread-score.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  /**
   * Share the score CARD itself (image), not result text:
   * native sheet with the PNG file where supported; otherwise download the card
   * so it can be sent from any app/chat.
   */
  const handleShare = async () => {
    try {
      const blob = await makeCardBlob();
      const file = new File([blob], 'sightread-score.png', { type: 'image/png' });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ title: 'SightRead score', text: buildShareText(result), files: [file] });
          setShareState('shared');
        } catch (shareErr) {
          if (shareErr instanceof DOMException && shareErr.name === 'AbortError') { setShareState('idle'); return; }
          downloadBlob(blob);
          setShareState('downloaded');
        }
      } else {
        downloadBlob(blob);
        setShareState('downloaded');
      }
    } catch (err) {
      // User-cancelled share sheets throw AbortError — not a failure.
      if (err instanceof DOMException && err.name === 'AbortError') { setShareState('idle'); return; }
      setShareState('failed');
    }
    window.setTimeout(() => setShareState('idle'), 3000);
  };

  const handleDownload = async () => {
    try {
      downloadBlob(await makeCardBlob());
      setShareState('downloaded');
    } catch {
      setShareState('failed');
    }
    window.setTimeout(() => setShareState('idle'), 3000);
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(buildShareText(result));
      setShareState('copied');
    } catch {
      setShareState('failed');
    }
    window.setTimeout(() => setShareState('idle'), 3000);
  };

  const shareLabel =
    shareState === 'shared' ? '✓ Score card shared!' :
    shareState === 'downloaded' ? '✓ Card downloaded — send it anywhere!' :
    shareState === 'copied' ? '✓ Result text copied!' :
    shareState === 'failed' ? 'Sharing failed — try Download card' :
    'Share score card';

  return (
    <>
      <ConfettiBurst />
    <div className="pop-in mx-auto flex w-full max-w-[1240px] flex-col gap-4">
      <div className="flex flex-col items-center text-center">
        <h1 className="text-[30px] font-black tracking-tight lg:text-[36px]" style={{ color: 'var(--ink)' }}>Session Complete!</h1>
        <p className="mt-1 text-sm font-semibold" style={{ color: 'var(--muted)' }}>{settingsLine}</p>
        <p className="mt-1 text-[15px] font-extrabold" style={{ color: 'var(--primary-ink)' }} role="status">{encouragement}</p>
      </div>

      <section className="glass glass-strong p-5 sm:p-6" aria-label="Session results">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { value: `${shownAcc}%`, label: 'Accuracy', color: 'var(--primary-ink)', big: true },
            { value: `${stats.correctAttempts}/${stats.totalAttempts}`, label: 'Correct', color: 'var(--good)', big: true },
            { value: String(shownStreak), label: 'Best Streak', color: 'var(--warn)' },
            { value: avg > 0 ? `${(avg / 1000).toFixed(1)}s` : '—', label: 'Avg Time', color: 'var(--good)' },
            { value: formatDuration(result.totalMs), label: 'Total Time', color: 'var(--primary-ink)' },
          ].map((s) => (
            <div key={s.label} className="glass-chip !rounded-[24px] px-4 py-4 text-center">
              <div className={`font-black leading-none ${s.big ? 'text-[32px]' : 'text-[24px]'}`} style={{ color: s.color }}>{s.value}</div>
              <div className="mt-1 text-[11px] font-bold uppercase tracking-wide" style={{ color: 'var(--muted)' }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="flex flex-col gap-4">
          {missed.length > 0 ? (
            <section className="glass glass-strong p-5 sm:p-6" aria-label="Notes to practice more">
              <h2 className="text-[13px] font-extrabold uppercase tracking-[0.14em]" style={{ color: 'var(--muted)' }}>Notes to practice more</h2>
              <ul className="mt-3 flex flex-col gap-1">
                {missed.map(([label, count]) => (
                  <li key={label} className="flex items-center gap-3">
                    <span className="w-14 flex-none text-[15px] font-extrabold" style={{ color: 'var(--ink)' }}>{label.replace('#', '♯')}</span>
                    <span className="min-w-0 flex-1">
                      <span className="sr-only">Missed {count} times</span>
                      <span aria-hidden="true" className="block h-2.5 overflow-hidden rounded-full" style={{ background: 'rgba(74,127,167,0.18)' }}>
                        <span className="block h-full rounded-full" style={{ width: `${Math.max(8, (count / maxMissed) * 100)}%`, background: 'var(--primary-grad)', opacity: 0.9 }} />
                      </span>
                    </span>
                    <span className="w-9 flex-none text-right text-sm font-extrabold" style={{ color: 'var(--muted)' }} aria-hidden="true">{count}×</span>
                  </li>
                ))}
              </ul>
              <p className="sr-only">{missed.map(([l, c]) => `${l} missed ${c} times`).join('. ')}</p>
            </section>
          ) : acc > 0 ? (
            <p className="glass px-5 py-4 text-center text-sm font-bold" style={{ color: 'var(--good)' }}>
              Perfect — no missed notes this session!
            </p>
          ) : null}

          {/* share-card preview (decorative; the downloadable PNG renders from the same data) */}
          <div aria-hidden="true" className="overflow-hidden rounded-[28px] border border-white/70 p-5 shadow-[var(--shadow-glass)]"
            style={{ background: 'linear-gradient(135deg,#BFF1FC 0%,#36D7F7 55%,#0783A8 100%)' }}>
            <div className="rounded-[20px] bg-[#F8F3F0]/90 p-4 backdrop-blur-sm">
              <div className="flex items-baseline justify-between">
                <p className="text-lg font-black" style={{ color: '#2B211F' }}>SightRead</p>
                <p className="text-xs font-bold" style={{ color: '#06748F' }}>{new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</p>
              </div>
              <p className="mt-1 text-[44px] font-black leading-none" style={{ color: '#0783A8' }}>{acc}%</p>
              <p className="mt-1 text-[13px] font-bold" style={{ color: '#06748F' }}>{settingsLine}</p>
              <p className="mt-1 text-[13px] font-semibold" style={{ color: '#2B211F' }}>
                Correct {stats.correctAttempts}/{stats.totalAttempts} · Best streak {stats.bestStreak} · Avg {avg > 0 ? `${(avg / 1000).toFixed(1)}s` : '—'}
              </p>
            </div>
          </div>
        </div>

        <section className="glass glass-strong p-5 sm:p-6" aria-label="Share and next steps">
          <h2 className="text-[13px] font-extrabold uppercase tracking-[0.14em]" style={{ color: 'var(--muted)' }}>Share your score</h2>
          <p className="mt-2 text-sm font-medium" style={{ color: 'var(--muted)' }}>
            Shares your score-card image — send it to a teacher, parent, or any chat.
          </p>
          <div className="mt-4 flex flex-col gap-3">
            <button type="button" className="btn-primary min-h-[54px] w-full !text-[17px]" onClick={handleShare} aria-live="polite">
              <ShareIcon /> {shareLabel}
            </button>
            <button type="button" className="btn-glass min-h-[50px] w-full" onClick={handleDownload}>
              <DownloadIcon /> Download card
            </button>
            <button type="button" className="btn-glass min-h-[50px] w-full" onClick={handleCopyText} aria-live="polite">
              Copy result text
            </button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t pt-4" style={{ borderColor: 'var(--glass-edge)' }}>
            <button type="button" className="btn-glass min-h-[52px]" onClick={onSettings}>← Settings</button>
            <button type="button" className="btn-primary min-h-[52px] !text-[17px]" onClick={onPlayAgain}>Play Again</button>
          </div>
        </section>
      </div>
    </div>
    </>
  );
}
