# Deployment — SightRead

SightRead is a static Vite/React PWA (no backend, no accounts, data in `localStorage`).
Deployment = build `dist/` once, serve it with nginx in a hardened container.

```
GitHub push/tag ──► CI: lint + test + build ──► Docker build (3 stages)
                       │                              │
                       │                        Trivy scan + smoke test (/healthz, headers)
                       ▼                              ▼
                 (tag vX.Y.Z) ──► CD: push image to GHCR ──► manual SSH deploy to VPS
                                                                  docker compose up -d ──► :8080/healthz = ok
```

## Docker: why three stages

| Stage | Base image | Contents | Ships? |
|---|---|---|---|
| `deps` | `node:22-bookworm-slim` (rich) | `npm ci` from lockfile (Node + ~133 MB `node_modules`) | No |
| `builder` | `deps` | source, `lint && test && build` quality gate, `dist/` | No |
| `runtime` | `nginxinc/nginx-unprivileged:1.31.7-alpine3.24` | only `dist/` + `nginx.conf`, uid 101, port 8080 | **Yes — 116 MB** |

The runtime stage runs `apk upgrade` at build time (as root, then back to uid 101)
because published base images lag the Alpine security repo — Trivy/CI gates this
(0 HIGH/CRITICAL at time of writing). The rich Node stage exists only at build time (native deps, TypeScript, Vite, Vitest).
The final image carries none of it: no Node, no source, no devDependencies.

```bash
docker build -t sightread:local .          # build (runs lint+tests as a gate)
docker run --rm -p 8080:8080 sightread:local
curl http://127.0.0.1:8080/healthz         # -> ok
```

## Docker Compose (local / VPS)

```bash
cp .env.example .env        # APP_PORT, IMAGE_TAG, SIGHTREAD_IMAGE
docker compose up -d --build
docker compose ps           # healthcheck: healthy
curl http://127.0.0.1:8080/healthz
docker compose logs -f app
docker compose down
```

`docker-compose.yml` runs the app read-only (`read_only: true` + tmpfs `/tmp`),
`no-new-privileges`, all capabilities dropped, CPU/memory capped, log rotation
(10 MB × 3), auto-restart, and a `/healthz` healthcheck.

## nginx hardening (`nginx.conf` + `nginx-security-headers.inc`)

- CSP `default-src 'self'` (scripts `'self'` only; styles `'unsafe-inline'` for VexFlow/React inline styles), `frame-ancestors 'none'`, `object-src 'none'`.
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`.
- `Permissions-Policy: microphone=(self), camera=(), geolocation=(), payment=()` — mic mode keeps working, everything else stays off.
- Hashed `/assets/*`: `Cache-Control: public, max-age=31536000, immutable`, missing assets `404` (never HTML-as-JS).
- `/`, `/index.html`, `/sw.js`: `no-cache` so new deploys reach users (and the service worker revalidates).
- gzip for JS/CSS/SVG/JSON; `/healthz` for Docker/CI probes.

> **Microphone + HTTPS:** `getUserMedia` needs a secure context. `http://localhost`
> counts as secure, so mic mode works locally in Docker. On a real domain/LAN IP,
> serve over HTTPS (e.g. Caddy/Traefik/reverse proxy terminating TLS in front of
> `:8080`, or a CDN) — plain HTTP on a non-localhost host will block the mic.

## CI (`.github/workflows/ci.yml`)

On every push to `main` and every PR: `npm ci` → lint → 33 unit tests → production
build → Docker build (BuildKit cache) → live smoke test (healthz, page title, CSP +
Permissions-Policy headers) → Trivy scan (fails on unfixed HIGH/CRITICAL). Least-privilege
`contents: read`, per-ref concurrency cancels superseded runs.

## CD (`.github/workflows/cd.yml`)

| Trigger | What |
|---|---|
| Push tag `vX.Y.Z` | Build + scan + push `ghcr.io/<owner>/sightread:<version>` (+ short-SHA tag) |
| Workflow dispatch, `deploy=true` | Same release build, then SSH deploy to the VPS |

**Deploy job settings** (Settings → Secrets and variables → Actions):

| Kind | Name | Value |
|---|---|---|
| Variable | `DEPLOY_HOST` | VPS hostname/IP (job is skipped while empty) |
| Variable | `DEPLOY_USER` | SSH user, e.g. `deploy` |
| Variable | `DEPLOY_PATH` | App dir on the VPS holding `docker-compose.yml`, e.g. `/opt/sightread` |
| Variable | `DEPLOY_KNOWN_HOSTS` | Output of `ssh-keyscan -t ed25519 <host>` (pinned host key) |
| Secret | `DEPLOY_SSH_KEY` | Private key authorized for `DEPLOY_USER` (public-key auth only) |

Protect the job further with a `production` GitHub Environment + required reviewers.
The VPS needs Docker + Compose, and either a pullable (public) GHCR image or
`docker login ghcr.io` with a read-only PAT for the deploy user.

### VPS first-time setup

```bash
sudo useradd -m deploy && sudo usermod -aG docker deploy
sudo mkdir -p /opt/sightread && sudo chown deploy /opt/sightread
# put docker-compose.yml + .env there (SIGHTREAD_IMAGE=ghcr.io/<owner>/sightread, APP_PORT=8080)
# behind TLS: point your reverse proxy (Caddy works) at 127.0.0.1:8080
```

### Rollback

Images are immutable and versioned — rollback is a tag change, no rebuild:

```bash
cd /opt/sightread
SIGHTREAD_IMAGE=ghcr.io/<owner>/sightread IMAGE_TAG=<previous-version> docker compose up -d
curl -fsS http://127.0.0.1:8080/healthz
```

### Service-worker cache

`public/sw.js` uses a versioned cache name (`sightread-v2`). Bump it (`v3`, `v4`, …)
whenever a deploy changes the app shell, so old clients drop the stale cache on
activate. `no-cache` on `/sw.js` (nginx) keeps the update check prompt.

## ops runbook (short)

```bash
docker compose ps                       # status + health
docker compose logs -f app              # tail logs
docker compose exec app wget -qO- http://127.0.0.1:8080/healthz
docker compose down && docker compose up -d   # restart
```

## Showcase / resume checklist

Demo script (60 seconds): open the live URL → start a Tap session → answer a few
notes → finish → show the score card + Download card → switch to Piano mode and
play with the computer keyboard → (on `localhost`/HTTPS) Mic mode with a real phone
piano app. Show the GitHub Actions green run and `docker images` (116 MB final vs the
133 MB builder `node_modules` that never ships).

Screenshots to capture: home (light + dark), tap session, piano mode phone scroll,
summary card PNG, CI workflow run, `docker compose ps` healthy.

Resume bullets you can honestly claim:

- Shipped a PWA end-to-end: React/TypeScript/Vite, VexFlow notation, autocorrelation pitch detection, WebAudio synth — no backend.
- Containerized with a 3-stage Dockerfile (rich Node builder → slim unprivileged nginx runtime, 116 MB), read-only FS, dropped caps, resource limits, healthchecks.
- Hardened nginx: CSP/Permissions-Policy/X-Frame-Options, immutable hashed-asset caching, gzip, SPA fallback with strict 404s.
- CI/CD on GitHub Actions: lint+test+build gate baked into the image build, live smoke tests, Trivy vulnerability scanning, GHCR releases from semver tags, SSH deploy with pinned host key + environment approval, one-command rollback by image tag.

## Known gaps deferred from the code-vs-spec review

Documented in the repo specs (`SPEC.md`, `SPEC-REDESIGN.md`, `SPEC-PIANO.md`), not yet
implemented — fix before claiming "100% spec parity" anywhere:

- Pause/resume session (only Reset exists today).
- Playwright browser smoke tests (unit seams only: 33 Vitest tests).
- Mini staff rendering for "notes to practice more" (bars/counts only today).
- Default note ranges and palette differ from the written specs (code: Treble G3–C5 / Bass C3–C4, cyan `#36D7F7` theme; specs/README describe other values).
- Session bundle is 1.42 MB (785 kB gzip, mostly VexFlow via `Notation`) — lazy-load `Notation` inside the session screen to cut first-session chomp time.
