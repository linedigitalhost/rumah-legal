# Rumah Legal Indonesia — Website App

Company profile, portal klien, dan dashboard admin PT Rumah Legal Indonesia (Banjarmasin).

| Dokumen | Isi |
|---------|-----|
| [docs/PRD.md](docs/PRD.md) | Kebutuhan produk |
| [docs/PLANNING.md](docs/PLANNING.md) | Tahapan, task, dan padanan model per agent |
| [docs/WORKFLOW.md](docs/WORKFLOW.md) | Cara Claude Code, Codex, dan Antigravity bekerja bersama |
| [docs/PROGRESS.md](docs/PROGRESS.md) | Status terkini & log serah terima |
| [AGENTS.md](AGENTS.md) | Aturan wajib untuk semua AI agent |

**Status:** Tahap 0 berjalan (lihat [docs/PROGRESS.md](docs/PROGRESS.md)).

## Menjalankan Secara Lokal

Butuh Node.js 24 (atau Docker) dan PostgreSQL.

```bash
cp .env.example .env      # isi DATABASE_URL dan BETTER_AUTH_SECRET
npm ci                    # sekaligus menjalankan prisma generate
npm run dev               # http://localhost:3000
```

Isi data awal: `npm run db:migrate` lalu `npm run db:seed` (aman diulang).

Pemeriksaan sebelum PR: `npm run check` (lint + typecheck + build) dan `npm run format:check`.

Tanpa Node.js terpasang, jalankan perintah yang sama di container:

```bash
docker run --rm -it -v "$PWD":/w -w /w -p 3000:3000 node:24-slim sh -c "npm ci && npm run dev -- -H 0.0.0.0"
```

**Hosting:** CasaOS menjalankan image Docker dari `ghcr.io` (dibangun otomatis oleh GitHub Actions).
