# ADR 0001 — Stack Aplikasi

**Status:** Diterima · **Tanggal:** 2026-12-14

## Konteks
Butuh satu codebase untuk website publik (perlu SEO), portal klien, dan dashboard admin.
Dikerjakan bergantian oleh Claude Code, Codex, dan Antigravity — jadi stack harus populer, terdokumentasi luas, dan konsisten.

## Keputusan

| Bagian | Pilihan |
|--------|---------|
| Runtime | **Node.js 24 LTS** |
| Framework | **Next.js** versi stabil terbaru, **App Router**, `output: "standalone"` |
| Bahasa | TypeScript `strict: true` |
| Styling | **Tailwind CSS v4** (konfigurasi via `@theme` di CSS) |
| Komponen | **shadcn/ui** (Radix), ikon **lucide-react** |
| Form | react-hook-form + **zod** (skema zod dipakai bersama di client & server) |
| ORM | **Prisma 7** (stabil; jangan naik ke 8 selama masih RC) + PostgreSQL 17 |
| Email | Nodemailer via SMTP (penyedia bebas, diatur lewat env) |
| Rich text (Tahap 4) | Tiptap, disimpan sebagai JSON + HTML yang sudah disanitasi |
| Test | Vitest (unit), Playwright (E2E) |
| Package manager | **npm** saja, `package-lock.json` wajib di-commit |
| Format & lint | ESLint (config Next) + Prettier |

## Alasan
- Next.js App Router memberi SSG/ISR untuk halaman publik dan Server Components/Server Actions untuk portal & admin — tanpa backend terpisah.
- `standalone` menghasilkan image Docker kecil, cocok untuk CasaOS.
- Semua pilihan di atas sangat dikenal oleh ketiga agent, sehingga hasilnya konsisten.

## Konsekuensi
- Logika bisnis **tidak** ditulis di komponen; lihat ADR 0006.
- Upgrade versi mayor (Next, Prisma, Tailwind) = task tersendiri, bukan sambil lalu.
- Image Docker berbasis `node:24-slim` wajib memasang `openssl` (dibutuhkan Prisma).
- Node.js belum terpasang di mesin pengembang utama; setup lokal boleh memakai container `node:24`.
