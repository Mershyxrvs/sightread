# SightRead — Realistic Piano Keyboard Spec

**Status:** ready-for-agent · Addendum to `SPEC.md` / `SPEC-REDESIGN.md`. Practice logic, scoring, ranges, and input modes are unchanged — only the Piano-mode keyboard's rendering, interaction, and labelling change.

## Problem Statement

As a learner, I find the on-screen piano does not look or feel like a piano: flat labelled strips, missing black keys in Beginner mode, click-delayed responses, and no sense of pressing a key. It breaks immersion and teaches inaccurate keyboard geography.

## Solution

Rebuild the Piano-mode keyboard with real piano geometry and physical interaction: correctly patterned black keys (always visible; decorative in Beginner, playable in Advanced), fallboard + felt strip, bevelled/glossy keys with depth shadows, instant press-down triggering with a dip animation (mouse, touch, and computer keyboard alike), no labels by default with an opt-in Home setting for beginners, fit-to-width on desktop/tablet and a snap-scrolling keyboard on phones.

## User Stories

1. As a learner, I want the on-screen keyboard to look like a real piano, so that what I practise transfers to a real instrument.
2. As a beginner, I want black keys visible in their correct pattern even in Beginner mode, so that I learn the keyboard geography before sharps are tested.
3. As a learner, I want black keys to be clearly non-interactive in Beginner mode, so that I am never marked wrong for a note outside the lesson.
4. As an advanced learner, I want playable black keys in correct position (never between E–F or B–C), so that sharp notes are where they belong.
5. As a learner, I want keys to respond the instant I press them, so that playing feels immediate with no click delay.
6. As a learner, I want keys to visibly dip when pressed, so that the instrument feels physical.
7. As a desktop user, I want my computer keyboard to drive the same keys with the same dip animation, so that input method never matters.
8. As a learner, I want no labels on the keys by default, so that the keyboard looks real and I learn positions by sight.
9. As a beginner, I want an opt-in Home-page toggle to show note labels on the keys, so that I can scaffold learning and remove it when ready.
10. As a phone user, I want full-size tappable keys I can scroll horizontally with snapping, so that every key stays easy to hit.
11. As a learner, I want the keyboard to auto-scroll on small screens so the target region stays in view, so that I never hunt for the right octave.
12. As a learner who drags a finger/mouse across keys, I want only the first key judged, so that glissando accidents never count as wrong answers.
13. As a learner, I want correct/wrong key feedback (tint + existing sound/word feedback), so that correctness never depends on labels.

## Implementation Decisions

- **Fixed two-octave span (supersedes range-shaped span):** the keyboard ALWAYS shows exactly two chromatic octaves (C→B, C→B: 24 keys, 14 white + 10 black), anchored to the C of the current target note's octave, so the answer is always present and the pattern repeats identically. (Earlier draft generated keys from the practice range, which started mid-octave — confusing.) Practice ranges still govern which notes are *asked*; the displayed span only governs which keys exist. Computer-keyboard mapping starts at the span's C anchor.
- **Geometry from pitch, not layout hacks:** keys are generated chromatically over the span: naturals become white keys, sharps become black keys centred on the boundary between their neighbouring whites, with no black key between E–F or B–C. Black key ≈62% of a white key's width and ≈60% of its height.
- **Construction:** fallboard panel with brand strip, thin felt strip, white keys with ivory gradient/side shadows/front face, black keys glossy with top bevel — inside the existing glass panel; correct/wrong tints overlay the key materials.
- **Beginner behaviour:** black keys render as non-interactive, dimmed decoration (`span`, not buttons); Advanced: fully playable buttons. White-key range/difficulty pools unchanged.
- **Interaction:** judgement + sound fire on `pointerdown` (no click delay); a pressed-state dip applies until `pointerup`/`pointercancel`/leave; subsequent pointer entries during a drag are ignored (first key only, glissando never judged). Native button `click` with `detail === 0` (keyboard/AT activation) also judges exactly once. Computer-keyboard mapping (existing A W S E… map) drives the same visuals and judgement.
- **Labels:** new persisted setting `showKeyLabels`, default **false** (no labels anywhere). A Home toggle — shown in the Input-mode section only in Piano mode, like the mic sensitivity slider — turns white-key labels on/off for beginners. Old stored settings without the field load as false.
- **Responsive:** desktop/tablet fit-to-width (flex whites); below ~640px the key row scrolls horizontally with snap alignment and a ~44px minimum white-key width, auto-scrolling (container-local, no page scroll) to keep the target key's octave in view when the note changes.
- **Accessibility:** keys remain real `<button>`s with aria-labels (labels setting only affects visible text), ≥44px targets on phones via the scroll minimum, focus rings visible, reduced-motion disables dip/particle animation (judgement timing unchanged).

## Testing Decisions

- Existing seams only (per `SPEC.md`): pure domain tests extended for the new setting default/migration and for chromatic key generation (pattern correctness: no black key after E/B, counts per range, beginner decoration vs advanced playable keys) as a pure function extracted from the component.
- Browser seam (Playwright): screenshots Beginner vs Advanced (black-key pattern), desktop fit vs phone scroll, pressed-state capture, labels off (default) vs on (via Home toggle); scripted pointer-down + computer-keyboard answers advance a session; drag-across-keys does not double-judge.

## Out of Scope

- Polyphonic/multi-touch chords, sustain pedal, velocity sensitivity, sampled piano audio (synth unchanged).
- Glissando judgement, octave-shift buttons (range setting already governs span).
- Changing note pools, scoring rules, or the computer-keyboard mapping.

## Further Notes

- Confirmed with the user (grilling Round 6, Q37–Q43): Q39 overridden — no labels by default, opt-in via Home toggle for beginners (all white keys labelled when enabled).
- Test seams match `SPEC.md`: pure core + one browser walkthrough; no new seams.
