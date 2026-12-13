# 01: Scaffold, Liquid Glass design system, and Home/Settings

**What to build:** The app shell and the Home screen a learner opens first: SightRead branding, aurora background with drifting soft blobs, frosted-glass cards, light/dark glass theme toggle, and the full settings surface (clef segmented control, difficulty, per-clef note-range pickers, notes-per-session slider, input-mode selector, mic sensitivity slider revealed only for mic mode, hide-note-name and show-hints toggles, Start Session button). Settings persist locally and are restored on reload. Pure domain core for settings + note pools lands here with unit tests.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Dev server serves the app; Home renders at 390px and 1280px with no horizontal scroll
- [x] All settings controls work and persist across reload (localStorage, versioned)
- [x] Dark/light toggle swaps tokens only; contrast ≥4.5:1; visible focus rings; ≥44px targets
- [x] Reduced-motion disables ambient drift animations
- [x] Unit tests: settings round-trip/migration; beginner vs advanced note pools per clef/range
