# 06: PWA, accessibility pass, and final verification

**What to build:** Ship-readiness: installable PWA (manifest, generated icons, theme colour, offline app-shell cache), full accessibility pass (contrast in both themes, focus-visible everywhere, keyboard-only completion of a tap session, screen-reader labels, reduced-motion, colour-independent feedback), responsive verification at 375/768/1024/1440px, production build, and our own screenshot set compared screen-by-screen against the reference captures.

**Blocked by:** 03: On-screen piano and computer-keyboard input; 04: Microphone pitch-detection mode; 05: Summary polish, on-device history, and sharing.

**Status:** done

- [x] Production build passes; app loads offline after first visit (service worker verified)
- [x] Keyboard-only user can complete a full tap session; focus always visible
- [x] No horizontal scroll or clipped controls at 375/768/1024/1440px in either theme
- [x] Final screenshots (Home/Session×3 modes/Summary, mobile+desktop, light+dark) reviewed against reference set
- [x] README with run/build/deploy instructions
