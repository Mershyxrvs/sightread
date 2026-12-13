# SightRead — Sight-Reading Practice

A fully functional piano sight-reading practice app inspired by
[Piano Pal](https://piano-pal.noptimized.com/), redesigned with an Apple-style
**Liquid Glass** UI (coral `#F0485F` glossy pills over warm cream `#F8F3F0`, light by default with a warm dark-glass mode).

Practise reading treble and bass notes three ways:

- **🎤 Microphone** — play on a real piano/keyboard; pitch detection listens and judges.
- **🎹 Piano keys** — realistic on-screen piano (fallboard, felt strip, correctly
  patterned black keys — visible but decorative in Beginner, playable in Advanced),
  press-down dipping keys for touch/mouse plus computer-keyboard mapping. Key labels
  are off by default; beginners can enable them in Home settings.
- **👆 Tap to choose** — pick the note from 4 options, no piano needed.

Includes per-clef note ranges, Beginner (white keys) / Advanced (♯) difficulty,
staff-position hints and mnemonics, live stats (accuracy, streak, average time),
a summary with “notes to practice more”, shareable results, on-device session
history, sound with mute, light/dark themes, and offline PWA support.
Everything is stored locally in your browser — no accounts, no server.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
```

Microphone mode needs a secure context: `localhost` works; for LAN/phone testing
use HTTPS (e.g. `npx vite --host` behind a tunnel, or any static HTTPS host).

## Build & deploy

```bash
npm run build      # static output in dist/
npm run preview    # preview the production build
```

Or with Docker (multi-stage: rich Node builder → slim unprivileged nginx, ~116 MB):

```bash
docker compose up -d --build   # http://localhost:8080 (health: /healthz)
```

Full runbook — nginx hardening, CI/CD (GitHub Actions → GHCR → VPS), rollback,
and the HTTPS requirement for mic mode: see [`DEPLOYMENT.md`](DEPLOYMENT.md).

## Test

```bash
npm test           # domain core + pitch-detection unit tests (Vitest)
```

## How it works

- **Notation:** [VexFlow](https://www.vexflow.com/) engraving (real clefs, ledger
  lines, accidentals) — `src/components/Notation.tsx`
- **Pitch detection:** autocorrelation with RMS/clarity gates scaled by the
  sensitivity slider + multi-vote confirmation — `src/lib/mic.ts`
- **Sound:** WebAudio synth (piano-ish harmonics, no audio files) — `src/lib/audio.ts`
- **Scoring (matches the reference):** wrong answers keep you on the same note to
  retry; accuracy is per-attempt (correct ÷ total attempts); Correct shows as
  `completed/totalAttempts`.
- **Design:** Liquid Glass tokens (blur + saturate glass over drifting
  coral/cream aurora blobs), `prefers-reduced-motion` respected, ≥44px targets,
  visible focus, colour-independent feedback — `src/index.css`

Spec and ticket breakdown: `SPEC.md` and `.scratch/sightread/issues/`.
