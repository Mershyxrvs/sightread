# SightRead — Sight-Reading Practice

[![CI](https://github.com/Mershyxrvs/sightread/actions/workflows/ci.yml/badge.svg)](https://github.com/Mershyxrvs/sightread/actions/workflows/ci.yml)
[![CD](https://github.com/Mershyxrvs/sightread/actions/workflows/cd.yml/badge.svg)](https://github.com/Mershyxrvs/sightread/actions/workflows/cd.yml)

A local-first piano sight-reading practice app, inspired by Piano Pal and redesigned
with an Apple-style **Liquid Glass** UI — cyan-gradient glossy pills over a warm cream
background, light by default with a warm dark-glass mode.

Open the page, pick a clef and difficulty, and practise immediately — by tapping
answers, playing the on-screen piano, using your computer keyboard, or playing a
real piano that the microphone listens to. No accounts, no server: settings and
history stay in your browser.

## Features

- **Microphone mode** — play on a real piano/keyboard; autocorrelation pitch
  detection with sensitivity gates listens and judges your note.
- **Piano keys mode** — realistic on-screen piano (fallboard, felt strip, correctly
  patterned black keys — visible but decorative in Beginner, playable in Advanced)
  with press-down key animation for touch/mouse, plus computer-keyboard mapping.
  Key labels are off by default; beginners can enable them in Home settings.
- **Tap-to-choose mode** — pick the note from 4 options. No piano needed.
- Per-clef note ranges, Beginner (white keys) / Advanced (sharps) difficulty,
  staff-position hints and mnemonics, and an optional note-name display.
- Live stats during a session (accuracy, streak, average response time, progress),
  a summary with "notes to practice more", a shareable 1200×630 score card
  (native share / copy text / download), and on-device session history.
- Sound with mute, light/dark themes, `prefers-reduced-motion` support, and
  offline PWA support after first load.

## Quick start

### Local development

Requires Node ≥ 22.12.

```bash
npm install
npm run dev        # http://localhost:5173
```

Microphone mode needs a secure context: `localhost` works; for LAN/phone testing
use HTTPS (e.g. `npx vite --host` behind a tunnel, or any static HTTPS host).

### Docker

```bash
# Run the published image
docker run --rm -p 8080:8080 ghcr.io/mershyxrvs/sightread:1.0.2

# Or build locally with Compose
docker compose up -d --build   # http://localhost:8080 (health: /healthz)
```

The image is multi-stage: a rich Node 22 builder (install → lint/test gate →
production build) ships only static files to a slim, unprivileged nginx runtime
(116 MB, uid 101, read-only filesystem). Full runbook — nginx hardening, CI/CD,
rollback, and the HTTPS requirement for mic mode: see [`DEPLOYMENT.md`](DEPLOYMENT.md).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Type-check (`tsc -b`, strict) + production build to `dist/` |
| `npm run preview` | Preview the production build |
| `npm test` | Vitest unit tests (domain core + pitch detection) |
| `npm run lint` | oxlint over the repo (excluding `node_modules`) |

## How it works

- **Notation:** VexFlow engraving (real clefs, ledger lines, accidentals) —
  `src/components/Notation.tsx`
- **Pitch detection:** autocorrelation with RMS/clarity gates scaled by the
  sensitivity slider + multi-vote confirmation — `src/lib/mic.ts`
- **Sound:** WebAudio synth (piano-ish harmonics, no audio files) — `src/lib/audio.ts`
- **Scoring:** wrong answers keep you on the same note to retry; accuracy is
  per-attempt (correct attempts ÷ total attempts), so retries lower it; the
  summary shows Correct as attempts (`correctAttempts/totalAttempts`).
- **Design:** Liquid Glass tokens (blur + saturate glass over drifting aurora
  blobs), ≥44px touch targets, visible focus, and feedback that never relies on
  colour alone — `src/index.css`

## Tech stack

| Area | Choice |
|---|---|
| App | React 19, TypeScript (strict), Vite 8 |
| Notation / audio | VexFlow 5, WebAudio (synthesized, no samples) |
| Styling | Tailwind CSS 4 + CSS custom-property design tokens |
| Tests | Vitest (pure domain core + pitch-vote logic) |
| Delivery | Multi-stage Docker, nginx (unprivileged), PWA service worker |
| CI/CD | GitHub Actions → Trivy scan → GHCR image → SSH deploy |

## Project structure

```
src/
  components/   Home/session/summary screens, Notation, PianoKeyboard, MicPanel
  lib/          Pure domain core: notes, session stats, settings/history,
                mic pitch detection, piano-key geometry, share card
  App.tsx       Screen routing + Home settings
public/         PWA manifest, icons, service worker
Dockerfile      3-stage build (deps → builder → nginx runtime)
docker-compose.yml
.github/workflows/  CI + CD pipelines
```

## Development workflow

- `main` is production-only and protected (pull requests required).
- Day-to-day work happens on `new-features`; merge via PR into `main`.
- Tagging `vX.Y.Z` on `main` publishes the Docker image to GHCR via CD.

## Specs

Feature specs and ticket breakdowns live in `SPEC.md`, `SPEC-REDESIGN.md`,
`SPEC-PIANO.md`, and `.scratch/sightread/issues/`.

---

SightRead · by Mershy
