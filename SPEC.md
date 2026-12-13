# SightRead — Spec

**Status:** ready-for-agent · **Tracker label:** ready-for-agent (local files, no remote tracker configured)
**Reference:** Piano Pal (https://piano-pal.noptimized.com/) — feature-parity-plus, fully redesigned.

## Problem Statement

Learners who are beginning to read piano music need a low-friction way to practise
note-reading on both staves until recognition is instant. Existing practice tools are
either visually dated/playful in a child-only way, require a paid app, or give no
feedback loop tied to a real instrument. A learner wants to open a page, choose a clef
and difficulty, and immediately practise — by tapping answers, pressing on-screen keys,
using their computer keyboard, or playing a real piano that listens through the
microphone — then see exactly which notes they keep missing.

## Solution

SightRead is a free, local-first sight-reading practice web app inspired by Piano Pal's
proven three-screen loop (Home/Settings → Practice Session → Summary), rebuilt with a
superior Apple-style **Liquid Glass** UI/UX: soft blue/green aurora gradients behind
frosted translucent glass, white surfaces, rounded system typography, and calm motion.
It offers three ways to answer — tap-to-choose, on-screen piano (touch/mouse/computer
keyboard), and microphone pitch detection for a real piano/keyboard — with optional
staff-position hints and mnemonics, immediate correct/wrong feedback with sound, live
stats, a worthwhile summary (accuracy, streak, timing, notes to practise more), and
on-device session history. No accounts, no server: settings and history persist only in
the browser. Works on phone, tablet, and desktop, offline after first load (PWA).

## User Stories

1. As a beginner pianist, I want to choose treble, bass, or both clefs, so that I practise the staff I am learning.
2. As a learner, I want a Beginner mode with white keys only, so that I am not overwhelmed by accidentals at first.
3. As an advancing learner, I want an Advanced mode adding sharps, so that I keep progressing.
4. As a learner, I want to limit practice to a note range I can already read (per clef), so that practice stays productive.
5. As a learner, I want to choose how many notes a session has (10–100), so that I can fit practice into my day.
6. As a learner without a piano nearby, I want Tap-to-Choose mode (pick the note from 4 options), so that I can practise anywhere with no equipment.
7. As a learner at a real piano, I want Microphone mode that hears the note I play, so that my real instrument is part of practice.
8. As a learner on a phone or laptop with no piano, I want an on-screen piano keyboard I can tap/click, so that answering feels like playing.
9. As a desktop user, I want my computer keyboard mapped to piano keys, so that answering is fast and familiar.
10. As a learner, I want each note shown on a properly engraved staff (correct clef, ledger lines, accidentals), so that what I practise looks like real sheet music.
11. As a beginner, I want optional hints under the staff (staff position such as "Ledger line below"/"Line 2", mnemonic words such as "Every Good Boy Does Fine", landmarks like Middle C / Treble G / Bass F), so that I can learn positions instead of guessing. In Tap mode the options also show solfege names (Do/Re/Mi…), as in the reference.
12. As a learner testing myself, I want to hide the note name, so that I cannot cheat by reading the label.
13. As a learner, I want instant feedback on every answer (colour + ✓/✗ + sound), so that I immediately know whether I was right.
14. As a learner, I want wrong answers in mic mode to prompt another try rather than failing instantly, so that I learn the note before moving on.
15. As a learner, I want a Skip option, so that I am never stuck on one note.
16. As a learner, I want to hear the target note played, so that I can connect its sound to its position.
17. As a learner, I want piano tones and feedback sounds without waiting for audio files, so that sound is instant and the app stays light/offline-capable.
18. As a learner, I want a mute control, so that I can practise quietly in shared spaces.
19. As a learner, I want live stats during a session (correct count, current streak, average response time, progress), so that I can see improvement as I go.
20. As a learner, I want to pause/resume a session, so that interruptions do not ruin timing data.
21. As a learner, I want a summary after each session showing accuracy, correct/total, best streak, average response time, and total time, so that I know how I did.
22. As a learner, I want the summary to list the notes I miss most, so that I know what to practise next.
23. As a parent/teacher, I want to share or copy a text summary of the result, so that progress can be reported without an account.
24. As a returning learner, I want my settings remembered automatically, so that I do not reconfigure every visit.
25. As a returning learner, I want a short on-device history of past sessions, so that I can see my trend over time.
26. As a privacy-conscious user, I want no accounts and no data leaving my device, so that practice history stays mine.
27. As a mic-mode user, I want microphone denial handled gracefully with a one-tap switch to another mode, so that I am never stuck.
28. As a mic-mode user, I want to adjust mic sensitivity, so that noisy rooms and quiet pianos both work.
29. As an advanced/troubleshooting user, I want optional diagnostics (detected note, signal quality), so that I can tell a setup problem from a wrong note.
30. As a phone user, I want the whole app usable one-handed with large touch targets and no sideways scrolling, so that practice works on the bus.
31. As a user who prefers dark environments, I want an Apple-style dark glass theme, so that night practice is comfortable.
32. As a user with motion sensitivity, I want animations to respect reduced-motion settings, so that the app does not make me uncomfortable.
33. As a user who cannot rely on colour alone, I want correct/wrong also shown with symbols, words, and sound, so that feedback is unambiguous.
34. As a keyboard-only user, I want visible focus on every control, so that I can operate the whole app without a mouse.
35. As a learner, I want to install SightRead to my home screen and use it offline, so that practice is always one tap away.

## Implementation Decisions

- **Feature parity-plus:** Ship the reference loop (Home/Settings → Session → Summary)
  with its full settings surface — clef (Treble/Bass/Both), difficulty
  (Beginner naturals-only / Advanced with sharps), per-clef note range, notes per
  session (10–100, default 50), hide-note-name toggle, show-hints toggle, input mode,
  mic sensitivity (1–10, default Medium) — and add on-screen piano + computer-keyboard
  input as a third mode. supported modes: `tap`, `piano`, `mic`. First-visit default
  input mode is `tap` (zero permission friction).
- **Notation:** VexFlow renders every staff — clefs, ledger lines, accidentals — matching
  the reference's engraving quality. No hand-drawn SVG staff.
- **Note pool:** Beginner pools are natural notes in friendly defaults (Treble C4–G5,
  Bass C2–C4) narrowed/extended by the per-clef range picker; Advanced adds sharps in
  range. With Both clefs, notes are drawn from the union of both pools and each is
  rendered on its own clef. Session generation avoids immediate repeats of the same
  note (as in the reference).
- **Session flow (corrected from reference screenshots):** One note at a time. Correct
  ⇒ chime, green flash, auto-advance after ~800 ms. Wrong in ANY mode ⇒ marked wrong,
  stay on the same note and retry (Try 2, 3… counter; options/keys remain active);
  the note only completes when answered correctly or Skipped, and progress counts
  completed notes. Accuracy is per-attempt (correct attempts ÷ total attempts), so
  retries lower it — observed 33% at 8/10 progress after wrong taps, and the Summary
  shows Correct as attempts (`10/31` for a 10-note session with 31 attempts). Every note
  eventually missed at least once is tracked for summary. Response time per note is
  measured for stats but never used to punish. Header has a Reset button (restart
  session) as in the reference.
- **Sound:** WebAudio synth only (no samples): piano-ish note tones (harmonic partials
  with decay envelope) for piano keys and "hear note", short pleasant/warning tones for
  feedback. Single persisted mute toggle.
- **Mic:** `getUserMedia` with echo/noise/AGC disabled; pitch via autocorrelation with
  RMS/flatness/clarity gates scaled by sensitivity; a note is accepted only after
  repeated agreeing votes (~5) plus a short hold. Live "heard: X" readout. Diagnostics
  panel collapsed by default. Permission denied/unavailable ⇒ friendly glass alert with
  one-tap switch to tap mode.
- **Stats & summary:** Live HUD (correct, streak, avg response time, progress bar).
  Summary: accuracy %, correct/total, best streak, avg response time, total time,
  top-5 most-missed notes with mini staff rendering, Play Again / Settings actions,
  Share (Web Share API) with clipboard fallback producing the same text shape as the
  reference. Past summaries persist locally as history listed on Home, with clear-history.
- **Persistence:** Settings and history in `localStorage` only; no backend, no accounts,
  no analytics. Schema-versioned keys so old data migrates safely.
- **Stack:** Vite + React + TypeScript, statically built. Tailwind utility styling with
  CSS custom-property design tokens (light/dark). Icons are inline SVG (Lucide-style),
  never emoji-as-icons (emojis may appear in share text only if user-facing copy needs it).
- **Liquid Glass design system** (adapted from ui-ux-pro-max style search — glassmorphism
  rules; the search's Claymorphism/indigo suggestion was rejected in favour of the
  user's explicit Apple direction): aurora background of soft white → mint → azure with
  slowly drifting blurred colour blobs for the glass to refract; glass surfaces
  `rgba(255,255,255,.55–.70)` light / deep-slate translucent dark, `backdrop-filter:
  blur(20–28px) saturate(180%)`, 1px translucent-white border plus inner top highlight,
  radius 24–32px, layered soft shadows; primary actions soft-blue→mint gradient glass
  pills; system rounded type stack (`-apple-system`/`SF`-like, Inter fallback), tight
  heading tracking; dark theme swaps tokens only, never layout. Motion: 150–300 ms
  ease-out micro-interactions, `prefers-reduced-motion` disables ambient animation.
- **Accessibility (priority 1, from ui-ux-pro-max):** text contrast ≥4.5:1 in both themes,
  visible focus rings on all controls, ≥44px touch targets, error/state never conveyed
  by colour alone (✓/✗/words/sound), semantic labels on icon buttons, mobile-first
  responsive at 375/768/1024/1440px with no horizontal scroll.
- **PWA:** manifest + theme colour + generated icons; app-shell caching for offline use;
  no push notifications.
- **Branding:** Name "SightRead", tagline "Sight-reading practice". Original mascot and
  name not reused; clean all-ages Apple aesthetic, hints remain an optional aid.
- **Test seams (highest seams, fewest):** (1) a pure domain core — note-pool generation,
  session state/stats reducer, settings/history persistence — unit-tested with no DOM;
  (2) one browser-level smoke seam — scripted Playwright walkthrough of
  Home → session (each input mode) → Summary at mobile + desktop widths, asserting
  visible behaviour and capturing screenshots. Component-level tests only where a pure
  seam cannot reach (e.g. pitch-detection vote logic, kept as a pure function).

## Testing Decisions

- Good tests assert external behaviour only: given settings, which notes can appear;
  given an answer, how stats/session state change; given stored data, what loads back.
  No assertions on internal implementation details or exact class names.
- Domain core tests cover: beginner vs advanced pools, per-clef ranges, both-clef
  union, no-immediate-repeat, streak/accuracy/avg-time math, missed-notes ranking,
  settings round-trip and migration, history append/clear.
- Pitch-vote logic tested with synthetic frame sequences (steady pitch accepted after
  required votes; jitter/noise rejected) — never with a real microphone in CI.
- Browser smoke (Playwright, headless Chromium, fake media device): complete a short
  tap session to Summary; play piano-mode note via keyboard mapping; mic mode with fake
  device reaches listening state or the graceful fallback; screenshots at 390px and
  1280px compared against the reference captures for layout sanity.
- Prior art: none — greenfield repo; these seams are established by this spec.

## Out of Scope

- Accounts, cloud sync, social features, leaderboards, payments.
- Curriculum/lessons, learning pieces, ear training, rhythm/metronome training.
- Multi-note chords/intervals as a first release (single-note reading only, as reference).
- Real sampled piano audio, MIDI device input, recording/export of audio.
- Push notifications; iOS/Android native apps (PWA only).
- Reproducing the reference's mascot, name, branding, or earthy sage/clay visual theme.

## Further Notes

- Reference analysis (bundle + screenshots) is kept outside the repo; screenshots of the
  reference informed layout parity only — no assets or copy are reused.
- Build order is incremental vertical slices (see `.scratch/sightread/issues/`):
  scaffold/design-system → tap-mode loop → piano/keyboard → mic → summary/history polish
  → PWA + final verification. Each slice is demoable on its own.
- Known risk: microphone pitch detection quality varies by room/instrument; mitigated by
  the sensitivity slider, vote gates, live readout, and tap/piano fallbacks.
- Known risk: `backdrop-filter` cost on low-end phones; mitigated by keeping blur radii
  modest and surfaces few.
