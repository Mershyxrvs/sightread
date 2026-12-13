# 03: Key labels setting and Beginner black-key behaviour

**What to build:** No labels on keys by default; a Home-page toggle (shown in Piano mode) enables white-key note labels for beginners, persisted in settings. Black keys are always visible in the correct pattern — dimmed, non-interactive decoration in Beginner, fully playable in Advanced.

**Blocked by:** 01: Piano geometry and visual construction.

**Status:** done

- [x] `showKeyLabels` defaults false; old stored settings load as false; toggle persists across reload
- [x] Labels off: zero key text; labels on: every white key labelled, none on black keys
- [x] Beginner black keys render as non-focusable decoration (taps do nothing, never judged); Advanced black keys judge normally
- [x] Unit tests: setting default/migration round-trip; key-generation counts per difficulty
