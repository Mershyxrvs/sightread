# 02: Tap-to-Choose session loop through to Summary

**What to build:** The core practice loop end-to-end in Tap mode: VexFlow-engraved staff showing one note, optional hint card (position, mnemonic, landmark) and note name, "Which note is shown?" with 4 options, correct/wrong feedback (colour + ✓/✗ + sound; correct auto-advances, wrong stays on the same note for retry with a Try counter — matching the reference's observed behaviour), Skip, Reset, live HUD (accuracy per-attempt, correct, streak, avg time, progress), and a Summary screen (accuracy, correct/total, best streak, avg/total time, top missed notes, Play Again / Settings). Completing a 10-note tap session reaches Summary.

**Blocked by:** 01: Scaffold, Liquid Glass design system, and Home/Settings.

**Status:** done

- [x] Both-clef sessions render each note on its own staff; no immediate repeats
- [x] Feedback tones + synth sound engine work; mute toggle persists
- [x] Session state/stats core unit-tested (streak, accuracy, avg time, missed ranking)
- [x] Playwright smoke: scripted tap session Home → Summary at mobile + desktop widths, screenshots captured
