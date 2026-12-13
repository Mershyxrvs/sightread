import { useEffect, useRef } from 'react';
import { Accidental, Formatter, Renderer, Stave, StaveNote, Voice } from 'vexflow';
import type { PracticeNote } from '../lib/notes';

interface NotationProps {
  note: PracticeNote;
  /** hex/named colour for the note head+stem; undefined = ink */
  color?: string;
  height?: number;
  ariaLabel?: string;
}

/** Renders a single engraved note on a staff (VexFlow SVG). */
export default function Notation({ note, color, height = 200, ariaLabel }: NotationProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const draw = () => {
      const width = el.clientWidth || 320;
      el.innerHTML = '';
      const renderer = new Renderer(el, Renderer.Backends.SVG);
      renderer.resize(width, height);
      const context = renderer.getContext();
      const staveWidth = Math.min(width - 16, width >= 760 ? 380 : width >= 540 ? 300 : 210);
      const x = Math.max(8, (width - staveWidth) / 2);
      // VexFlow defaults to black fills; resolve the theme ink so dark mode stays legible.
      const ink = getComputedStyle(el).color;
      const fill = color ?? (ink && ink !== 'rgb(0, 0, 0)' ? ink : '#12303c');
      context.setFillStyle(fill).setStrokeStyle(fill);

      const stave = new Stave(x, height / 2 - 52, staveWidth);
      stave.addClef(note.clef);
      stave.setContext(context).draw();
      const staveNote = new StaveNote({
        clef: note.clef,
        keys: [note.vexKey],
        duration: 'q',
        autoStem: true,
      });
      staveNote.setStyle({ fillStyle: fill, strokeStyle: fill });
      if (note.sharp) staveNote.addModifier(new Accidental('#'), 0);

      const voice = new Voice({ numBeats: 1, beatValue: 4 });
      voice.addTickables([staveNote]);
      new Formatter().joinVoices([voice]).format([voice], staveWidth - 120);
      voice.draw(context, stave);

      const svg = el.querySelector('svg');
      if (svg) {
        svg.setAttribute('width', '100%');
        svg.style.display = 'block';
        svg.setAttribute('role', 'img');
        if (ariaLabel) svg.setAttribute('aria-label', ariaLabel);
      }
    };
    draw();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => draw()) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [note, color, height, ariaLabel]);

  return <div ref={ref} className="w-full" style={{ color: 'var(--ink)' }} aria-label={ariaLabel} />;
}
