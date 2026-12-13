# 05: Exact two-octave keyboard every time

**What to build:** The piano always shows exactly two full octaves (C..B, C..B — 24 keys, 14 white + 10 black), anchored to the current target note's octave, instead of the partial practice-range span. Answer always on the keyboard; pattern identical every session.

**Blocked by:** 01: Piano geometry and visual construction.

**Status:** done

- [x] Keyboard span is always 24 chromatic keys starting/ending on C/B pattern regardless of range/target
- [x] Target note always present (span anchored to target octave); computer-keyboard map starts at span C
- [x] Unit tests: two-octave counts and C-anchor for natural and sharp targets
- [x] Screenshots desktop + mobile (auto-scroll to target octave) reviewed
