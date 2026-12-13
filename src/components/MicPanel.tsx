import { useEffect, useMemo, useRef, useState } from 'react';
import { VoteTracker, detectPitch, frameRms, gatesForSensitivity, midiToLabel, type PitchResult } from '../lib/mic';
import type { PracticeNote } from '../lib/notes';

interface MicPanelProps {
  target: PracticeNote;
  sensitivity: number;
  muted: boolean;
  onVerdict: (correct: boolean) => void;
  onSwitchToTap: () => void;
}

type PermState = 'pending' | 'granted' | 'denied' | 'unsupported' | 'error';

const MicIconLarge = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0" /><path d="M12 19v3" />
  </svg>
);

export default function MicPanel({ target, sensitivity, muted, onVerdict, onSwitchToTap }: MicPanelProps) {
  const gates = useMemo(() => gatesForSensitivity(sensitivity), [sensitivity]);
  const [perm, setPerm] = useState<PermState>('pending');
  const [heard, setHeard] = useState<string | null>(null);
  const [diag, setDiag] = useState<{ rms: number; clarity: number; votes: number } | null>(null);
  const [showDiag, setShowDiag] = useState(false);
  const trackerRef = useRef(new VoteTracker(gates.votesRequired));
  const verdictRef = useRef(onVerdict);
  verdictRef.current = onVerdict;
  const targetRef = useRef(target);
  targetRef.current = target;

  // reset votes when the target note changes
  useEffect(() => {
    trackerRef.current.reset();
    setHeard(null);
  }, [target.id]);

  useEffect(() => {
    trackerRef.current = new VoteTracker(gates.votesRequired);
  }, [gates.votesRequired]);

  useEffect(() => {
    let cancelled = false;
    let raf = 0;
    let stream: MediaStream | null = null;
    let audioCtx: AudioContext | null = null;

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (!cancelled) setPerm('unsupported');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
          video: false,
        });
      } catch (err) {
        if (!cancelled) setPerm(err instanceof DOMException && err.name === 'NotAllowedError' ? 'denied' : 'error');
        return;
      }
      if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
      setPerm('granted');

      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) { setPerm('error'); return; }
      audioCtx = new AC();
      if (audioCtx.state === 'suspended') void audioCtx.resume().catch(() => {});
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 4096;
      source.connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      const tracker = trackerRef.current;

      const loop = () => {
        if (cancelled || !audioCtx) return;
        analyser.getFloatTimeDomainData(samples);
        const rms = frameRms(samples);
        const pitch: PitchResult | null = detectPitch(samples, audioCtx.sampleRate, gates);
        setHeard(pitch ? midiToLabel(pitch.midi) : null);
        const stable = tracker.push(pitch ? pitch.midi : null);
        setDiag({ rms, clarity: pitch?.clarity ?? 0, votes: tracker.votes });
        if (stable !== null) {
          verdictRef.current(stable === targetRef.current.midi);
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    };

    void start();
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      void audioCtx?.close().catch(() => {});
    };
    // gates object identity changes with sensitivity; restart loop then (cheap)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gates]);

  void muted; // feedback sounds are handled by the session screen

  return (
    <section className="glass p-6" aria-label="Microphone listening">
      <p className="text-center text-[12px] font-extrabold uppercase tracking-[0.18em]" style={{ color: 'var(--muted)' }}>You played</p>

      {perm === 'pending' && (
        <div className="py-4 text-center">
          <p className="font-bold" style={{ color: 'var(--ink-soft)' }}>Allow microphone access to play on a real piano…</p>
        </div>
      )}

      {(perm === 'denied' || perm === 'unsupported' || perm === 'error') && (
        <div className="py-3 text-center" role="alert">
          <p className="font-bold" style={{ color: 'var(--bad)' }}>
            {perm === 'denied'
              ? 'Microphone access was denied. Please allow it in your browser settings and reload.'
              : perm === 'unsupported'
                ? 'This browser does not support microphone input.'
                : 'The microphone could not be started.'}
          </p>
          <button type="button" className="btn-primary mt-4 min-h-[48px] !text-base" onClick={onSwitchToTap}>
            Switch to Tap mode
          </button>
        </div>
      )}

      {perm === 'granted' && (
        <>
          <div className="flex items-center justify-center gap-3 py-2" aria-live="polite">
            <span className="glass-chip grid h-14 w-14 place-items-center" style={{ color: 'var(--primary-ink)' }} aria-hidden="true">
              <MicIconLarge />
            </span>
            <span className="text-[34px] font-black leading-none" style={{ color: heard ? 'var(--ink)' : 'var(--muted)' }}>
              {heard ?? '—'}
            </span>
          </div>
          <p className="text-center text-sm font-semibold" style={{ color: 'var(--muted)' }}>
            {heard ? `Heard: ${heard} — ${heard === target.label ? 'that’s it!' : 'keep listening…'}` : 'Listening… play the note shown on the staff'}
          </p>
        </>
      )}

      {perm === 'granted' && (
        <div className="mt-4 border-t pt-3" style={{ borderColor: 'var(--glass-edge)' }}>
          <button
            type="button"
            className="text-sm font-bold underline-offset-2 hover:underline"
            style={{ color: 'var(--muted)' }}
            aria-expanded={showDiag}
            onClick={() => setShowDiag((v) => !v)}
          >
            {showDiag ? 'Hide diagnostics' : 'Show diagnostics'}
          </button>
          {showDiag && diag && (
            <dl className="mt-2 grid grid-cols-3 gap-2 text-center text-sm" aria-label="Microphone diagnostics">
              {[
                { label: 'Level (RMS)', value: diag.rms.toFixed(4), ok: diag.rms >= gates.rmsGate },
                { label: 'Clarity', value: diag.clarity.toFixed(2), ok: diag.clarity >= gates.clarityGate },
                { label: 'Votes', value: `${diag.votes}/${gates.votesRequired}`, ok: diag.votes >= gates.votesRequired },
              ].map((d) => (
                <div key={d.label} className="glass-chip !rounded-2xl px-2 py-2">
                  <dd className="font-extrabold" style={{ color: d.ok ? 'var(--good)' : 'var(--ink-soft)' }}>{d.value} {d.ok ? '✓' : ''}</dd>
                  <dt className="text-[11px] font-bold uppercase tracking-wide" style={{ color: 'var(--muted)' }}>{d.label}</dt>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
    </section>
  );
}
