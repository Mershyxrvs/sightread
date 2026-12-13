# 04: Phone scrolling keyboard and final verification

**What to build:** Small-screen behaviour: fit-to-width on desktop/tablet, snap-scrolling keyboard with ≥44px white keys on phones that auto-scrolls (container-locally) to keep the target octave in view — then full verification across modes and widths.

**Blocked by:** 02: Press-down interaction and key-dip physics; 03: Key labels setting and Beginner black-key behaviour.

**Status:** done

- [x] At 390px: keyboard scrolls horizontally with snap, keys ≥44px wide, no page-level horizontal overflow
- [x] Target-note change auto-scrolls the key row without scrolling the page
- [x] Screenshots: Beginner/Advanced × desktop/phone × labels on/off, pressed state, reviewed for realism
- [x] Full test suite + production build pass; README piano section updated
