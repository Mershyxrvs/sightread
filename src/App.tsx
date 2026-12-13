import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  RANGE_OPTIONS,
  midiOfName,
  type Clef,
} from './lib/notes';
import {
  loadHistory,
  loadSettings,
  saveSettings,
  type InputMode,
  type SessionRecord,
  type Settings,
} from './lib/settings';
const SessionScreen = lazy(() => import('./components/SessionScreen'));
const SummaryScreen = lazy(() => import('./components/SummaryScreen'));
import type { SessionResult } from './lib/sessionResult';
import LogoMark from './components/LogoMark';

type Screen = 'home' | 'session' | 'summary';

// ---------- tiny inline SVG icons (Lucide-style, stroke) ----------
const MicIcon = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0" /><path d="M12 19v3" />
  </svg>
);
const HandIcon = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 11V6.5a1.5 1.5 0 0 0-3 0V11m0-5.5v-2a1.5 1.5 0 0 0-3 0V11m0-7.5a1.5 1.5 0 0 0-3 0V11m6-1a1.5 1.5 0 0 1 3 0v3c0 4-2.5 7-6.5 7S6 17.5 5 13.5L3.6 9a1.6 1.6 0 0 1 2.9-1.3L7 10" />
  </svg>
);
const PianoIcon = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 4v5M11 4v5M15 4v5M19 4v5" fill="currentColor" stroke="none" /><path d="M3 9h18" />
  </svg>
);
const SunIcon = () => (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>);
const MoonIcon = () => (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" /></svg>);
const PlayIcon = () => (<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5Z" /></svg>);
const TrashIcon = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m3 0-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /></svg>);

function sensitivityLabel(v: number): string {
  if (v <= 2) return 'Strict';
  if (v <= 5) return 'Medium';
  if (v <= 8) return 'Sensitive';
  return 'Max';
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-[13px] font-extrabold uppercase tracking-[0.14em]" style={{ color: 'var(--muted)' }}>
      {children}
    </h2>
  );
}

function Divider() {
  return <div aria-hidden="true" className="my-5 h-px w-full" style={{ background: 'linear-gradient(90deg, transparent, var(--glass-edge), transparent)' }} />;
}

function RangeRow({
  clefLabel, glyph, min, max, onMin, onMax,
}: {
  clefLabel: string; glyph: string; min: string; max: string;
  onMin: (v: string) => void; onMax: (v: string) => void;
}) {
  const opts = RANGE_OPTIONS;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-20 text-sm font-bold" style={{ color: 'var(--ink-soft)' }} aria-hidden="true">{glyph} {clefLabel}</span>
      <label className="sr-only" htmlFor={`min-${clefLabel}`}>{clefLabel} lowest note</label>
      <select id={`min-${clefLabel}`} className="glass-select" value={min} onChange={(e) => onMin(e.target.value)} aria-label={`${clefLabel} lowest note`}>
        {opts.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <span className="text-sm font-semibold" style={{ color: 'var(--muted)' }}>to</span>
      <label className="sr-only" htmlFor={`max-${clefLabel}`}>{clefLabel} highest note</label>
      <select id={`max-${clefLabel}`} className="glass-select" value={max} onChange={(e) => onMax(e.target.value)} aria-label={`${clefLabel} highest note`}>
        {opts.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

interface AppProps {
  /** injected for tests/preview; defaults to real localStorage-backed state */
  initialSettings?: Settings;
}

export default function App({ initialSettings }: AppProps) {
  const [settings, setSettings] = useState<Settings>(() => initialSettings ?? loadSettings());
  const [history, setHistory] = useState<SessionRecord[]>(() => loadHistory());
  const [screen, setScreen] = useState<Screen>('home');
  const [sessionKey, setSessionKey] = useState(0);
  const [result, setResult] = useState<SessionResult | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);

  useEffect(() => { saveSettings(settings); }, [settings]);

  const update = <K extends keyof Settings>(key: K, value: Settings[K]) =>
    setSettings((s) => ({ ...s, [key]: value }));

  const setRange = (clef: Clef, bound: 'min' | 'max', value: string) => {
    setSettings((s) => {
      const key = clef === 'treble' ? 'trebleRange' : 'bassRange';
      const cur = { ...s[key] };
      cur[bound] = value;
      if (midiOfName(cur.min) > midiOfName(cur.max)) {
        if (bound === 'min') cur.max = cur.min; else cur.min = cur.max;
      }
      return { ...s, [key]: cur };
    });
  };

  const startSession = () => {
    setSessionKey((k) => k + 1);
    setScreen('session');
  };

  const header = (
    <header className="relative z-10 flex flex-col items-center text-center">
      <div className="flex w-full items-start justify-between">
        <span className="w-11" aria-hidden="true" />
        <div className="glass-chip flex items-center gap-3 px-5 py-3" aria-hidden="true">
          <LogoMark size={44} />
          <span className="text-left">
            <span className="block text-[26px] font-black leading-none tracking-tight" style={{ color: 'var(--ink)' }}>SightRead</span>
            <span className="mt-1 block text-[13px] font-semibold" style={{ color: 'var(--muted)' }}>Sight-reading practice</span>
          </span>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label={settings.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={settings.theme === 'dark' ? 'Light' : 'Dark'}
          onClick={() => update('theme', settings.theme === 'dark' ? 'light' : 'dark')}
        >
          {settings.theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
      </div>
    </header>
  );

  const home = (
    <div className="pop-in grid w-full items-start gap-5 lg:grid-cols-[0.85fr_1.15fr] lg:gap-7">
      <div className="order-1 flex flex-col gap-5 lg:order-2">
      <div className="glass glass-strong p-6 sm:p-7">
        <section aria-label="Clef">
          <SectionTitle>Clef</SectionTitle>
          <div className="seg mt-3 w-full" role="group" aria-label="Clef">
            {([
              { v: 'treble', label: 'Treble', glyph: '𝄞' },
              { v: 'bass', label: 'Bass', glyph: '𝄢' },
              { v: 'both', label: 'Both', glyph: '𝄞𝄢' },
            ] as const).map((o) => (
              <button key={o.v} type="button" className="seg-btn flex-1 justify-center" data-active={settings.clef === o.v} aria-pressed={settings.clef === o.v}
                onClick={() => update('clef', o.v)}>
                <span aria-hidden="true" className="text-lg leading-none">{o.glyph}</span> {o.label}
              </button>
            ))}
          </div>
        </section>

        <Divider />

        <section aria-label="Difficulty">
          <SectionTitle>Difficulty</SectionTitle>
          <div className="seg mt-3 w-full" role="group" aria-label="Difficulty">
            {([
              { v: 'beginner', label: 'Beginner' },
              { v: 'advanced', label: 'Advanced' },
            ] as const).map((o) => (
              <button key={o.v} type="button" className="seg-btn flex-1 justify-center" data-active={settings.difficulty === o.v} aria-pressed={settings.difficulty === o.v}
                onClick={() => update('difficulty', o.v)}>
                {o.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm font-medium" style={{ color: 'var(--muted)' }}>
            {settings.difficulty === 'beginner' ? 'White keys only — great for starting out' : 'Adds sharp notes (F♯, C♯, G♯…) inside your chosen range'}
          </p>
        </section>

        <Divider />

        <section aria-label="Note range">
          <SectionTitle>Note range</SectionTitle>
          <p className="mt-1 text-sm font-medium" style={{ color: 'var(--muted)' }}>Limit practice to the notes you can already read</p>
          <div className="mt-3 flex flex-col gap-3">
            {(settings.clef === 'treble' || settings.clef === 'both') && (
              <RangeRow clefLabel="Treble" glyph="𝄞" min={settings.trebleRange.min} max={settings.trebleRange.max}
                onMin={(v) => setRange('treble', 'min', v)} onMax={(v) => setRange('treble', 'max', v)} />
            )}
            {(settings.clef === 'bass' || settings.clef === 'both') && (
              <RangeRow clefLabel="Bass" glyph="𝄢" min={settings.bassRange.min} max={settings.bassRange.max}
                onMin={(v) => setRange('bass', 'min', v)} onMax={(v) => setRange('bass', 'max', v)} />
            )}
          </div>
        </section>

        <Divider />

        <section aria-label="Notes per session">
          <SectionTitle>Notes per session: <span style={{ color: 'var(--primary-ink)' }}>{settings.noteCount}</span></SectionTitle>
          <input
            type="range" min={10} max={100} step={5} value={settings.noteCount}
            className="glass-range mt-4"
            aria-label="Notes per session"
            onChange={(e) => update('noteCount', Number(e.target.value))}
          />
          <div className="mt-1 flex justify-between text-xs font-semibold" style={{ color: 'var(--muted)' }}>
            <span>10</span><span>100</span>
          </div>
        </section>

        <Divider />

        <section aria-label="Input mode">
          <SectionTitle>Input mode</SectionTitle>
          <div className="seg mt-3 w-full" role="group" aria-label="Input mode">
            {([
              { v: 'tap', label: 'Tap to choose', icon: <HandIcon /> },
              { v: 'piano', label: 'Piano keys', icon: <PianoIcon /> },
              { v: 'mic', label: 'Microphone', icon: <MicIcon /> },
            ] as const).map((o) => (
              <button key={o.v} type="button" className="seg-btn flex-1 justify-center whitespace-nowrap" data-active={settings.inputMode === (o.v as InputMode)} aria-pressed={settings.inputMode === o.v}
                onClick={() => update('inputMode', o.v as InputMode)}>
                {o.icon} {o.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm font-medium" style={{ color: 'var(--muted)' }}>
            {settings.inputMode === 'tap' && 'Pick the correct note from 4 options — no piano needed'}
            {settings.inputMode === 'piano' && 'Play the note on the on-screen piano (or your computer keyboard)'}
            {settings.inputMode === 'mic' && 'Play on a real piano — the microphone detects the note'}
          </p>
          {settings.inputMode === 'piano' && (
            <div className="mt-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-bold" style={{ color: 'var(--ink)' }}>Show key labels</p>
                <p className="text-sm font-medium" style={{ color: 'var(--muted)' }}>Note names on the piano keys — off by default, like a real piano</p>
              </div>
              <button type="button" role="switch" aria-checked={settings.showKeyLabels} aria-label="Show piano key labels"
                className="switch" data-on={settings.showKeyLabels} onClick={() => update('showKeyLabels', !settings.showKeyLabels)} />
            </div>
          )}
          {settings.inputMode === 'mic' && (
            <div className="mt-4">
              <SectionTitle>Mic sensitivity: <span style={{ color: 'var(--primary-ink)' }}>{sensitivityLabel(settings.sensitivity)}</span></SectionTitle>
              <input
                type="range" min={1} max={10} step={1} value={settings.sensitivity}
                className="glass-range mt-3"
                aria-label="Microphone sensitivity"
                onChange={(e) => update('sensitivity', Number(e.target.value))}
              />
              <div className="mt-1 flex justify-between text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                <span>Strict (less noise)</span><span>Sensitive</span>
              </div>
            </div>
          )}
        </section>

        <Divider />

        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-bold" style={{ color: 'var(--ink)' }}>Hide note name</p>
              <p className="text-sm font-medium" style={{ color: 'var(--muted)' }}>Note name shown below the staff</p>
            </div>
            <button type="button" role="switch" aria-checked={settings.hideNoteName} aria-label="Hide note name"
              className="switch" data-on={settings.hideNoteName} onClick={() => update('hideNoteName', !settings.hideNoteName)} />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-bold" style={{ color: 'var(--ink)' }}>Show note hints</p>
              <p className="text-sm font-medium" style={{ color: 'var(--muted)' }}>Staff position &amp; mnemonic under each note</p>
            </div>
            <button type="button" role="switch" aria-checked={settings.showNoteHint} aria-label="Show note hints"
              className="switch" data-on={settings.showNoteHint} onClick={() => update('showNoteHint', !settings.showNoteHint)} />
          </div>
        </div>
      </div>

      <button type="button" className="btn-primary breathe w-full" onClick={startSession}>
        <PlayIcon /> Start Session
      </button>
      <p className="-mt-2 text-center text-sm font-semibold" style={{ color: 'var(--muted)' }}>
        {settings.inputMode === 'mic' ? 'Allow microphone access when prompted' : settings.inputMode === 'piano' ? 'Use the piano keys or your computer keyboard' : 'No microphone needed — tap the correct note'}
      </p>
      </div>

      <aside className="order-2 flex flex-col gap-5 lg:order-1" aria-label="About practice modes">
        <section className="glass glass-strong p-6 sm:p-7">
          <h2 className="text-[26px] font-black leading-tight tracking-tight" style={{ color: 'var(--ink)' }}>
            Read music<br />at a glance.
          </h2>
          <p className="mt-2 text-[15px] font-medium leading-relaxed" style={{ color: 'var(--muted)' }}>
            Short daily sessions on the staff you’re learning — treble, bass, or both —
            until every note is recognised instantly.
          </p>
          <ul className="mt-5 flex flex-col gap-3">
            {([
              { icon: <HandIcon size={20} />, title: 'Tap to choose', text: 'Pick the note from 4 options. No piano needed.' },
              { icon: <PianoIcon size={20} />, title: 'Piano keys', text: 'Play the on-screen piano, or your computer keyboard.' },
              { icon: <MicIcon size={20} />, title: 'Microphone', text: 'Play a real piano — SightRead listens and judges.' },
            ]).map((r) => (
              <li key={r.title} className="glass-chip flex items-center gap-3 !rounded-[20px] px-4 py-3">
                <span className="grid h-10 w-10 flex-none place-items-center rounded-full" style={{ background: 'var(--primary-grad)', color: '#fff', boxShadow: 'var(--shadow-pill)' }}>{r.icon}</span>
                <span>
                  <span className="block text-[15px] font-extrabold" style={{ color: 'var(--ink)' }}>{r.title}</span>
                  <span className="block text-sm font-medium" style={{ color: 'var(--muted)' }}>{r.text}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm font-medium leading-relaxed" style={{ color: 'var(--muted)' }}>
            Stats stay on this device. Wrong answers keep the note until you get it —
            that’s how it sticks.
          </p>
        </section>

      {history.length > 0 && (
        <section className="glass p-6" aria-label="Recent sessions">
          <div className="flex items-center justify-between">
            <SectionTitle>Recent sessions</SectionTitle>
            <button type="button" className="btn-glass !min-h-9 px-3 text-sm"
              onClick={() => { localStorage.setItem('sightread.history.v1', '[]'); setHistory([]); }}>
              <TrashIcon /> Clear
            </button>
          </div>
          <ul className="mt-3 flex flex-col gap-2">
            {history.slice(0, 5).map((h) => (
              <li key={h.id} className="flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold"
                style={{ background: 'var(--seg-bg)', border: '1px solid var(--glass-border)', color: 'var(--ink-soft)' }}>
                <span>{new Date(h.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · {h.inputMode === 'tap' ? 'Tap' : h.inputMode === 'piano' ? 'Piano' : 'Mic'} · {h.clef === 'both' ? 'Treble & Bass' : h.clef === 'treble' ? 'Treble' : 'Bass'} · {h.notesTarget} notes</span>
                <span className="font-extrabold" style={{ color: 'var(--primary-ink)' }}>{h.accuracy}%</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      </aside>
    </div>
  );

  const screenContent = useMemo(() => {
    if (screen === 'session') {
      return (
        <SessionScreen
          key={sessionKey}
          settings={settings}
          onSettingsChange={setSettings}
          onComplete={(r) => { setResult(r); setHistory(loadHistory()); setScreen('summary'); }}
          onExit={() => setScreen('home')}
        />
      );
    }
    if (screen === 'summary' && result) {
      return (
        <SummaryScreen
          result={result}
          onPlayAgain={startSession}
          onSettings={() => setScreen('home')}
        />
      );
    }
    return home;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, settings, result, sessionKey, history]);

  return (
    <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1240px] flex-col px-4 pb-10 pt-6 sm:px-6 lg:px-10">
      <div className="blob blob-a" aria-hidden="true" />
      <div className="blob blob-b" aria-hidden="true" />
      <div className="blob blob-c" aria-hidden="true" />
      {header}
      <main className="relative z-10 mt-6">
        <Suspense fallback={<div className="glass pop-in mx-auto max-w-[560px] p-8 text-center font-bold" role="status">Loading…</div>}>
          {screenContent}
        </Suspense>
      </main>
      <footer className="relative z-10 mt-auto pt-8 text-center text-xs font-semibold" style={{ color: 'var(--muted)' }}>
        SightRead · practice a little every day — Made with love by Mershy
      </footer>
    </div>
  );
}
