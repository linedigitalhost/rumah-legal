# AGENTS.md — Panduan Bersama untuk Semua AI Agent

File ini adalah **satu-satunya sumber aturan** untuk semua agent yang mengerjakan repo ini:
Claude Code, OpenAI Codex, Google Antigravity, atau agent lain.
`CLAUDE.md` dan `GEMINI.md` hanya menunjuk ke file ini — **ubah aturan di sini saja**.

## 1. Tentang Proyek

Website app PT Rumah Legal Indonesia (Banjarmasin): company profile + portal klien + dashboard admin
untuk layanan konsultasi hukum, pajak, bisnis, dan properti.

- Kebutuhan produk: [docs/PRD.md](docs/PRD.md)
- Tahapan & pembagian model: [docs/PLANNING.md](docs/PLANNING.md)
- Status kerja terkini & catatan serah terima: [docs/PROGRESS.md](docs/PROGRESS.md)
- Alur kerja multi-agent: [docs/WORKFLOW.md](docs/WORKFLOW.md)

## 2. Wajib Dilakukan Sebelum Mulai

1. `git pull origin main` — pastikan kode terbaru.
2. Baca `docs/PROGRESS.md` — lihat siapa sedang mengerjakan apa dan catatan serah terima terakhir.
3. Pastikan task Anda punya **GitHub Issue** dan tidak sedang dikerjakan agent lain (label `status:in-progress`).
4. Buat branch dari `main` dengan format penamaan di bawah.

## 3. Wajib Dilakukan Setelah Selesai

1. Jalankan pemeriksaan: `npm run lint && npm run typecheck && npm run build` (dan `npm test` bila ada). Semua harus lulus.
2. Perbarui `docs/PROGRESS.md`: centang task, tambah entri di **Log Serah Terima**.
3. Commit dengan format Conventional Commits, push branch, buka Pull Request ke `main` memakai template PR.
4. Jangan merge sendiri ke `main` kecuali diminta pemilik repo.

## 4. Konvensi

**Branch:** `<tipe>/t<tahap>.<nomor>-<deskripsi-singkat>` — contoh `feat/t1.4-form-kontak`, `fix/t3.2-upload-validasi`.

**Commit:** Conventional Commits, bahasa Inggris singkat, sebut task:
`feat(t1.4): add contact form with lead storage`
Tipe: `feat`, `fix`, `refactor`, `style`, `docs`, `test`, `chore`.

**Trailer agent** (wajib di setiap commit, agar jelas siapa mengerjakan):
```
Agent: <claude-code | codex | antigravity>
Model: <nama model yang dipakai>
```

## 5. Stack & Struktur (ditetapkan di Tahap 0)

Keputusan lengkap: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) dan [docs/adr/](docs/adr/). **Baca ADR sebelum mengubah stack.**

- Node.js 24 LTS · Next.js (App Router, `output: "standalone"`) + TypeScript strict
- Tailwind CSS v4 + shadcn/ui · react-hook-form + zod
- PostgreSQL 17 + Prisma
- Auth: **Better Auth**, role `SUPER_ADMIN`, `ADMIN`, `STAFF`, `DIRECTOR`, `CLIENT`
- File: volume lokal lewat `StorageDriver` (bukan MinIO)
- Package manager: **npm** (jangan campur dengan yarn/pnpm/bun)

Struktur folder (detail di ADR 0006):
```
src/
  app/                 # HANYA routing & UI
    (public)/ (auth)/ (client)/akun/ (admin)/admin/ api/
  components/  ui/ shared/ public/ client/ admin/
  server/              # "server-only": auth/, db.ts, services/, storage/, email/
  lib/                 # aman client+server: validation/, labels.ts, money.ts, dates.ts
  styles/
prisma/  schema.prisma  migrations/  seed.ts
docs/
```

Aturan lapisan: **halaman/action → zod → service (cek hak akses) → Prisma**.
Status order hanya diubah lewat `orderService.transition()`.

## 6. Aturan Kode

- TypeScript strict, tanpa `any` kecuali benar-benar perlu (beri komentar alasan).
- Validasi semua input dengan **zod**, di server.
- Server Components secara default; `"use client"` hanya bila perlu interaksi.
- Teks antarmuka dalam **Bahasa Indonesia** formal; nama variabel/fungsi dalam bahasa Inggris.
  Gaya, istilah baku, dan larangan klaim: [docs/COPYWRITING.md](docs/COPYWRITING.md).
- Jangan ubah file di luar lingkup task. Refactor besar = task terpisah.
- Jangan menambah dependensi baru tanpa menyebut alasannya di PR.

## 7. Design System (jangan menyimpang)

| Token | Hex |
|-------|-----|
| `navy-900` (primer) | `#0B1F3A` |
| `navy-700` | `#1C3557` |
| `gold-500` (aksen) | `#B8975A` |
| `gold-300` | `#D9C49A` |
| `gold-700` (teks emas di latar terang) | `#86672F` |
| `ivory` (latar) | `#F8F5EF` |
| `charcoal` (teks) | `#1F2328` |
| `slate` (teks sekunder) | `#5B6573` |
| `success` / `warning` / `danger` | `#2E7D5B` / `#B7791F` / `#9B2C2C` |

Heading: Playfair Display (serif). Isi: Inter. Gunakan token Tailwind, **bukan** hex langsung di komponen.
Token lengkap: `src/styles/theme.css` · Aturan: [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md). `gold-500` **tidak boleh** untuk teks di latar terang.
Gaya: elegan, banyak ruang kosong, aksen garis emas tipis, animasi halus. Kontras WCAG AA.

## 8. Keamanan & Privasi (tidak bisa ditawar)

- **Jangan pernah commit** `.env*`, kredensial, atau dokumen asli perusahaan/klien (akta, SK, KTP, NIK).
  Folder `private/` di-ignore untuk menyimpan dokumen sumber secara lokal.
- Dokumen klien disimpan di bucket **privat**, diakses lewat signed URL berumur pendek.
- Setiap endpoint admin/klien wajib cek sesi **dan** peran di server.
- Data pribadi (NIK, alamat rumah, KTP) tidak boleh tampil di halaman publik.
- Patuhi UU PDP No. 27/2022.

## 9. Bila Ragu

Jangan menebak keputusan produk. Tulis pertanyaan di bagian **Pertanyaan Terbuka** di `docs/PROGRESS.md`
dan di deskripsi PR, lalu lanjutkan bagian yang tidak bergantung pada jawabannya.

## 10. Blok Otomatis Next.js

Blok di bawah ditulis ulang otomatis oleh `next dev`. Biarkan dan ikut di-commit. Intinya: **baca dokumentasi di `node_modules/next/dist/docs/` sebelum menulis kode Next.js** — versi 16 berbeda dari data latih banyak agent.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
