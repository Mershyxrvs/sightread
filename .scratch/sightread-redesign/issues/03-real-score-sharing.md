# 03: Real score sharing — share card image + fallbacks

**What to build:** Score sharing that actually shares: a generated 1200×630 score-card PNG (palette-styled, same stats as Summary) sent with the result text via the native share sheet where supported, plus always-working Copy-text and Download-image buttons and a live card preview on the Summary screen.

**Blocked by:** 01: Blue palette + liquid-glass kit tokens. (02 for the Summary wide layout.)

**Status:** done

- [x] Share button opens native sheet with text+image when `canShare({files})`, text-only next, clipboard last resort; cancel is not an error
- [x] Download card produces a valid PNG locally; Copy text places the result text on the clipboard
- [x] Card shows accuracy, attempts, best streak, avg/total time, settings line, top missed notes, date
- [x] Browser smoke verifies clipboard copy and PNG download; screenshot of Summary with preview reviewed
