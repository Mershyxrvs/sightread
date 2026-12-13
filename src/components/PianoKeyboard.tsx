import { useEffect, useMemo, useRef, useState } from 'react';
import { midiOfName, type Clef, type Difficulty, type NoteRange } from '../lib/notes';
import { generatePianoKeys, generateTwoOctaveKeys, octaveAnchorMidi, whiteCount, type PianoKeyDef } from '../lib/pianoKeys';

export interface PlayedKey {
  label: string;
  midi: number;
}

interface PianoKeyboardProps {
  clef: Clef;
  range: NoteRange;
  difficulty: Difficulty;
  muted: boolean;
  showLabels?: boolean;
  targetLabel?: string;
  wrongLabel?: string;
  correctLabel?: string;
  disabled?: boolean;
  onKey: (key: PlayedKey) => void;
}

// computer-keyboard chromatic map starting at C (of the base octave below)
const KEY_MAP: Record<string, number> = {
  a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ';': 16,
};
const SEMITONE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

function labelForMidi(midi: number): string {
  const name = SEMITONE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return `${name}${octave}`;
}

export default function PianoKeyboard({
  clef, range, difficulty, muted, showLabels = false, targetLabel,
  wrongLabel, correctLabel, disabled, onKey,
}: PianoKeyboardProps) {
  void clef;
  void muted; // sound is played by the session (which owns the mute setting)

  const keys = useMemo(
    () => (targetLabel ? generateTwoOctaveKeys(octaveAnchorMidi(midiOfName(targetLabel))) : generatePianoKeys(range)),
    [range, targetLabel],
  );
  const whites = useMemo(() => keys.filter((k) => !k.isBlack), [keys]);
  const blacks = useMemo(() => keys.filter((k) => k.isBlack), [keys]);
  const nWhites = whiteCount(keys);
  const blacksPlayable = difficulty === 'advanced';

  const [pressedLabel, setPressedLabel] = useState<string | null>(null);
  const pressTimerRef = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const keyElsRef = useRef(new Map<string, HTMLElement>());

  const judge = (key: PianoKeyDef) => {
    if (disabled) return;
    setPressedLabel(key.label);
    onKey({ label: key.label, midi: key.midi });
  };

  // computer-keyboard map starts at the C anchor of the displayed two octaves
  const baseMidi = keys[0]?.midi ?? 60;

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (disabled || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;
      const offset = KEY_MAP[e.key.toLowerCase()];
      if (offset === undefined) return;
      const midi = baseMidi + offset;
      const label = labelForMidi(midi);
      const def = keys.find((k) => k.midi === midi);
      setPressedLabel(label);
      if (pressTimerRef.current) window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = window.setTimeout(() => setPressedLabel(null), 220);
      // Beginner: black keys are decorative — never judge them (SPEC-PIANO).
      if (def?.isBlack && !blacksPlayable) return;
      if (def) onKey({ label: def.label, midi: def.midi });
      else onKey({ label, midi });
    };
    const clearPressed = () => setPressedLabel(null);
    window.addEventListener('keydown', onDown);
    window.addEventListener('pointerup', clearPressed);
    window.addEventListener('pointercancel', clearPressed);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('pointerup', clearPressed);
      window.removeEventListener('pointercancel', clearPressed);
      if (pressTimerRef.current) window.clearTimeout(pressTimerRef.current);
    };
  }, [baseMidi, keys, onKey, disabled, blacksPlayable]);

  // keep the target octave visible when the key row scrolls (phones)
  useEffect(() => {
    const container = scrollRef.current;
    if (!container || !targetLabel) return;
    if (container.scrollWidth <= container.clientWidth) return;
    const el = keyElsRef.current.get(targetLabel);
    if (!el) return;
    const left = el.offsetLeft - (container.clientWidth - el.clientWidth) / 2;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    container.scrollTo({ left: Math.max(0, left), behavior: reduced ? 'auto' : 'smooth' });
  }, [targetLabel]);

  const whiteStyle = (key: PianoKeyDef): React.CSSProperties => {
    const pressed = pressedLabel === key.label;
    const isCorrect = correctLabel === key.label;
    const isWrong = wrongLabel === key.label;
    return {
      background: isCorrect
        ? 'linear-gradient(180deg,#BDEEDB 0%,#3FBF94 72%,#178a6c 100%)'
        : isWrong
          ? 'linear-gradient(180deg,#FFE0DA 0%,#F6A79B 72%,#E0786E 100%)'
          : pressed
            ? 'linear-gradient(180deg,#EFE6DC 0%,#E3D5C8 100%)'
            : 'linear-gradient(180deg,#FFFDF8 0%,#FCF6EE 68%,#EFE4D6 100%)',
      borderRight: '1px solid rgba(43,33,31,0.20)',
      boxShadow: pressed
        ? 'inset 0 -2px 4px rgba(90,60,40,0.25), inset 0 3px 6px rgba(90,60,40,0.18)'
        : 'inset 0 -7px 10px rgba(120,90,60,0.13), inset 1px 0 0 rgba(255,255,255,0.9)',
      transform: pressed ? 'translateY(2px)' : undefined,
      transition: 'transform 60ms ease-out, box-shadow 60ms ease-out, background 120ms ease-out',
      touchAction: 'pan-x',
    };
  };

  const blackStyle = (key: PianoKeyDef): React.CSSProperties => {
    const pressed = pressedLabel === key.label;
    const isCorrect = correctLabel === key.label;
    const isWrong = wrongLabel === key.label;
    return {
      left: `${((key.whiteIndexBefore + 1) / nWhites) * 100}%`,
      width: `${(0.62 / nWhites) * 100}%`,
      transform: `translateX(-50%)${pressed ? ' translateY(2px)' : ''}`,
      background: isCorrect
        ? 'linear-gradient(180deg,#4CC79C 0%,#178a6c 70%,#0d5c48 100%)'
        : isWrong
          ? 'linear-gradient(180deg,#E0786E 0%,#B03A32 70%,#8E2434 100%)'
          : pressed
            ? 'linear-gradient(180deg,#2A343B 0%,#05080A 100%)'
            : 'linear-gradient(180deg,#4A5A63 0%, #141E24 38%, #05080A 100%)',
      boxShadow: pressed
        ? '0 2px 4px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.28)'
        : '0 7px 9px -2px rgba(10,25,32,0.55), inset 0 1px 0 rgba(255,255,255,0.35), inset 0 -4px 5px rgba(255,255,255,0.10), inset -2px 0 3px rgba(255,255,255,0.10)',
      transition: 'transform 60ms ease-out, box-shadow 60ms ease-out, background 120ms ease-out',
      touchAction: 'pan-x',
    };
  };

  const keyHandlers = (key: PianoKeyDef) => ({
    onPointerDown: () => judge(key),
    // keyboard/AT-generated clicks have detail === 0; pointer clicks already judged on pointerdown
    onClick: (e: React.MouseEvent) => { if (e.detail === 0) judge(key); },
    onPointerLeave: () => setPressedLabel((cur) => (cur === key.label ? null : cur)),
  });

  return (
    <section className="glass min-w-0 w-full p-4 sm:p-5" aria-label="Piano keyboard">
      <p className="mb-3 text-center text-sm font-bold" style={{ color: 'var(--ink-soft)' }}>
        Play the note on the piano
      </p>

      {/* piano body: fallboard + felt + keys */}
      <div className="min-w-0 w-full overflow-hidden rounded-[14px] shadow-[0_18px_36px_-14px_rgba(20,40,50,0.55)]">
        <div
          className="flex h-10 items-center justify-between px-4"
          style={{ background: 'linear-gradient(180deg,#2C3E47 0%,#18242B 100%)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.14)' }}
          aria-hidden="true"
        >
          <span className="text-[11px] font-black tracking-[0.34em] text-[#F8F3F0]/90">SIGHTREAD</span>
          <span className="text-[9px] font-bold tracking-[0.3em] text-[#F8F3F0]/45">GRAND</span>
        </div>
        <div aria-hidden="true" style={{ height: 5, background: 'linear-gradient(180deg,#B02A3E,#7E1B2C)', boxShadow: '0 1px 3px rgba(0,0,0,0.35)' }} />

        <div
          ref={scrollRef}
          className="w-full min-w-0 overflow-x-auto lg:overflow-visible"
          style={{ scrollSnapType: 'x mandatory', background: '#0A0F12' }}
        >
          <div className="relative flex min-w-[616px] select-none lg:min-w-0" role="group" aria-label="Piano keys">
            {whites.map((key) => {
              const isWrong = wrongLabel === key.label;
              return (
                <div
                  key={key.label}
                  className="relative flex-1"
                  style={{ scrollSnapAlign: 'start' }}
                  ref={(el) => { if (el) keyElsRef.current.set(key.label, el); }}
                >
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={`Piano key ${key.label}`}
                    className={`block h-44 w-full sm:h-52 lg:h-60 ${isWrong ? 'shake' : ''}`}
                    style={whiteStyle(key)}
                    {...keyHandlers(key)}
                  >
                    {showLabels && (
                      <span className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-[11px] font-extrabold" style={{ color: '#75594F' }}>
                        {key.label}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}

            {blacks.map((key) =>
              blacksPlayable ? (
                <button
                  key={key.label}
                  type="button"
                  disabled={disabled}
                  aria-label={`Piano key ${key.label.replace('#', 'sharp ')}`}
                  className="absolute top-0 z-10 h-[62%] rounded-b-[7px]"
                  style={blackStyle(key)}
                  ref={(el) => { if (el) keyElsRef.current.set(key.label, el); }}
                  {...keyHandlers(key)}
                />
              ) : (
                <span
                  key={key.label}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 z-10 h-[62%] rounded-b-[7px] opacity-50"
                  style={blackStyle(key)}
                />
              ),
            )}
          </div>
        </div>
      </div>

      <p className="mt-3 hidden text-center text-xs font-semibold sm:block" style={{ color: 'var(--muted)' }}>
        Computer keyboard works too: A W S E D F T G Y H U J K = piano keys from {labelForMidi(baseMidi)}
        {showLabels ? '' : ' · turn on “Show key labels” on Home if you want note names'}
      </p>
    </section>
  );
}
