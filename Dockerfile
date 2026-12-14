# syntax=docker/dockerfile:1.7
# Image produksi Rumah Legal Indonesia (ADR 0002).
# Dibangun oleh GitHub Actions → ghcr.io, lalu dijalankan di CasaOS. Tidak ada build di server.

ARG NODE_VERSION=24

# ── base: Node + OpenSSL (wajib untuk Prisma; harus terpasang SEBELUM npm ci) ──
FROM node:${NODE_VERSION}-slim AS base
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
ENV NEXT_TELEMETRY_DISABLED=1

# ── deps: semua dependensi untuk build ──
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

# ── build: generate Prisma Client + next build ──
FROM base AS build
WORKDIR /app
# Nilai publik (URL, kontak) dimasukkan saat build — halaman di-prerender
ARG NEXT_PUBLIC_SITE_URL=https://rumahlegal.com
ARG NEXT_PUBLIC_WHATSAPP_NUMBER=""
ARG NEXT_PUBLIC_CONTACT_PHONE=""
ARG NEXT_PUBLIC_CONTACT_EMAIL=""
ARG NEXT_PUBLIC_OFFICE_HOURS="Senin–Jumat, 08.00–16.00 WITA"
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} \
    NEXT_PUBLIC_WHATSAPP_NUMBER=${NEXT_PUBLIC_WHATSAPP_NUMBER} \
    NEXT_PUBLIC_CONTACT_PHONE=${NEXT_PUBLIC_CONTACT_PHONE} \
    NEXT_PUBLIC_CONTACT_EMAIL=${NEXT_PUBLIC_CONTACT_EMAIL} \
    NEXT_PUBLIC_OFFICE_HOURS=${NEXT_PUBLIC_OFFICE_HOURS}
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate && npm run build && npm run build:seed

# ── migrate-tools: Prisma CLI minimal untuk `migrate deploy` di produksi ──
FROM base AS migrate-tools
WORKDIR /opt/migrate
COPY docker/migrate/package.json ./
RUN --mount=type=cache,target=/root/.npm npm install --omit=dev --no-audit --no-fund
COPY prisma.config.ts ./
COPY prisma ./prisma

# ── runner: image akhir yang dijalankan CasaOS ──
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    STORAGE_DIR=/data/files

COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
# Seed data awal: docker compose exec app node seed.mjs
COPY --from=build --chown=node:node /app/dist/seed.mjs ./seed.mjs
COPY --from=migrate-tools /opt/migrate /opt/migrate
COPY --chmod=755 docker/entrypoint.sh /usr/local/bin/entrypoint.sh

RUN mkdir -p /data/files && chown -R node:node /data
VOLUME ["/data/files"]

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

LABEL org.opencontainers.image.source="https://github.com/linedigitalhost/rumah-legal" \
      org.opencontainers.image.title="rumah-legal" \
      org.opencontainers.image.description="Website app PT Rumah Legal Indonesia"

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
