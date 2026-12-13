# SightRead — Redesign Spec (responsive layout, Liquid Glass kit palette, real sharing)

**Status:** ready-for-agent · Addendum to `SPEC.md` (original feature spec unchanged).

## Problem Statement

As a user on a large monitor, I find SightRead confined to a small portrait column
that wastes the screen, and on small phones some controls wrap awkwardly. I also want
the richer liquid-glass look from the reference kit images, in the supplied blue palette.
Finally, when I finish a session and tap Share, the app only copies text on my device
instead of actually sharing my score.

## Solution

Re-skin and re-layout the whole app without touching its practice logic, settings, or
stored data: (1) a fluid responsive layout — single column on phones, wider column on
tablets, two-column reflow inside a ~1240px container on desktops, with the engraved
staff scaling up on large screens; (2) a liquid-glass design system built on the
supplied palette (`#B3CFE5` sky, `#4A7FA7` mid-blue, `#F6FAFD` near-white, `#1A3D63`
navy) with glossy pill buttons, refracting glass edges, white inset inputs, and subtle
iridescent aurora glow behind the glass only; navy-derived dark theme; (3) real score
sharing — a generated 1200×630 score-card image shared with the result text via the
native share sheet where supported, plus explicit Copy-text and Download-image actions
that always work.

## User Stories

1. As a desktop user, I want the app to use my wide screen with a two-column layout, so that practice feels like a desktop app, not a scaled phone.
2. As a tablet user, I want a wider single column with a larger staff, so that reading is comfortable.
3. As a phone user, I want one clean column with no horizontal scrolling and controls on one row, so that everything stays thumb-friendly.
4. As a learner, I want the staff notation to grow on large screens, so that notes are easy to read from a distance.
5. As a user who likes the liquid-glass kit look, I want glossy pills, glowing glass edges, and white inset inputs, so that the app feels premium and tactile.
6. As a user, I want the supplied blue palette throughout, so that the app has a calm, cohesive identity.
7. As a dark-mode user, I want a navy-derived dark glass theme, so that night practice matches the identity.
8. As a learner finishing a session, I want Share to actually open my device's share sheet with my score text and a score-card image, so that I can send it to a teacher, parent, or friend's chat.
9. As a desktop user whose browser has no share sheet, I want Copy-text and Download-image buttons that always work, so that sharing never dead-ends.
10. As a parent/teacher receiving a shared score, I want a readable card image (accuracy, attempts, streak, timing, missed notes, settings, date), so that the result is understandable at a glance without opening the app.
11. As a returning user, I want my settings, history, and theme preserved exactly as before the redesign, so that nothing is lost.

## Implementation Decisions

- **Responsive reflow (CSS widths, no JS layout detection):** container fluid to 1240px;
  below 1024px single column (existing order); at ≥1024px Home = hero/history column +
  settings column, Session = staff card + answer panel side by side under a full-width
  HUD, Summary = 5-up stat row with missed-notes + share/actions columns. Notation
  stave width scales with container width (≈210px phone → 300px tablet → 380px desktop).
- **Palette tokens:** light — ink `#1A3D63`, primary `#4A7FA7`→`#2F6B99` gradient with
  sky `#B3CFE5` tints, surfaces near-white `#F6FAFD`; dark re-derived from navy
  (`#1A3D63` glass, `#B3CFE5` accents). Semantic correct/wrong colours retained
  (teal/red) because feedback must never rely on the brand palette alone.
- **Glass anatomy (kit reference):** glossy gradient pills with a white top-gloss layer
  and coloured drop shadow; glass cards gain top/bottom/side inner highlights
  (refracting edge) over a stronger blur+saturate; selects/inputs are white inset pills;
  aurora blobs add subtle lavender/teal iridescence behind the glass only — UI colours
  stay in the blue palette.
- **Sharing:** `shareCard` module renders a 1200×630 PNG on canvas from the same stats
  object as the Summary (accuracy, attempts, streak, times, settings line, top missed
  notes, date). Summary offers: primary Share (native sheet with text+file when
  `canShare({files})`, text-only sheet next, clipboard copy as last resort, user-cancel
  treated as idle), Copy-text, and Download-image (object-URL anchor). A live DOM preview
  of the card sits beside the actions.
- **No data migration:** settings/history keys and schemas unchanged; theme value
  (`light`/`dark`) unchanged — only token values change.

## Testing Decisions

- Existing seams only (per `SPEC.md`): pure domain core unit tests must stay green
  unchanged (redesign touches no session logic); share-text builder unit-exercised via
  existing stats tests; a new component-level check renders the share card to a Blob in
  the browser smoke (assert PNG blob produced, size > 0), since canvas is DOM-level.
- Browser seam (Playwright): screenshots at 390 / 768 / 1024 / 1440px × light/dark for
  Home, tap session, piano, mic, Summary; assert no horizontal overflow, staff legible
  in dark, segmented controls unwrapped at 390px; share flow: Copy-text places text on
  clipboard, Download produces a PNG file.

## Out of Scope

- Any change to practice logic, scoring, note pools, mic detection, or stored schemas.
- Server-side share links/OG unfurling (no backend by design); social posting APIs.
- New practice modes, accounts, or curriculum (unchanged from `SPEC.md`).

## Further Notes

- Test seams confirmed with the user in the grilling round (Q19–Q30): domain core +
  one browser walkthrough remain the only seams.
- The kit image's purple/teal hues are used only as background aurora glow; all
  interactive/UI colour comes from the supplied blue palette.
