# syntax=docker/dockerfile:1
# SightRead — multi-stage build
#   deps    : full Node 22 (Debian slim) + npm ci from the lockfile. Rich tooling
#             lives ONLY here, so it never reaches the shipped image.
#   builder : compile + gate the app (lint + tests must pass or the image build fails).
#   runtime : unprivileged nginx on Alpine — serves only dist/, runs as uid 101,
#             listens on 8080. No Node, no source, no devDependencies in the final image.

# ---------- stage 1: dependencies (rich image, throwaway) ----------
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci

# ---------- stage 2: build ----------
FROM deps AS builder
COPY . .
# Quality gate baked into the image build: a broken lint/test can never ship.
RUN npm run lint && npm test && npm run build

# ---------- stage 3: runtime (minimal) ----------
FROM nginxinc/nginx-unprivileged:1.31.7-alpine3.24 AS runtime
# Base images lag the Alpine security repo (Trivy caught busybox/zlib HIGHs
# with fixes already published). Patch OS packages at build time, then drop
# straight back to the unprivileged user. Trade-off: builds pick up security
# fixes without a base-image bump (slightly non-reproducible — the Trivy
# gate in CI is what keeps this honest).
USER root
RUN apk upgrade --no-cache && apk add --no-cache --upgrade busybox
USER 101

LABEL org.opencontainers.image.title="SightRead" \
      org.opencontainers.image.description="Sight-reading practice PWA (static Vite/React app served by nginx)" \
      org.opencontainers.image.source="https://github.com/Mershyxrvs/sightread"

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY nginx-security-headers.inc /etc/nginx/conf.d/security-headers.inc
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
