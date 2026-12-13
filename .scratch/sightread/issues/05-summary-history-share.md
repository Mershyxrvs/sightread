# 05: Summary polish, on-device history, and sharing

**What to build:** The finished progress story: Summary with accuracy ring, top-5 missed notes as mini-staff chips, Share (Web Share API) with clipboard fallback and a "Copied" confirmation, and session history persisted on-device — a recent-sessions list on Home (date, mode, accuracy) with clear-history. Play Again restarts the same settings.

**Blocked by:** 02: Tap-to-Choose session loop through to Summary.

**Status:** done

- [x] Every completed session (any mode) appends to history; survives reload; clear-history works
- [x] Share text matches stats shown on screen; clipboard fallback confirmed in smoke test
- [x] Missed-notes ranking matches unit-tested core logic; mini-staff chips render correct clef/accidental
- [x] History empty-state and corruption-tolerant load (bad stored data falls back to defaults)
