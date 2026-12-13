# 03: On-screen piano and computer-keyboard input

**What to build:** Piano input mode: a scaled on-screen piano (touch/mouse) covering the active range, played keys sound the synth piano tone and are judged like tap answers, correct key highlights, wrong key shows the right one. Computer-keyboard mapping (A W S E D F …) plays the same piano and judges the same way. "Hear this note" preview button plays the target note in every mode.

**Blocked by:** 02: Tap-to-Choose session loop through to Summary.

**Status:** done

- [x] Piano keys (click/touch) and keyboard mapping both answer and advance the session
- [x] Piano range follows selected clef/difficulty (sharps present only in Advanced)
- [x] Hear-note preview works in tap, piano, and mic modes; respects mute
- [x] Smoke test: keyboard-driven answer advances a session; screenshots at 390px/1280px
