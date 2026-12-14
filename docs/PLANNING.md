# Planning Pengembangan — Website App PT Rumah Legal Indonesia

Acuan: [PRD.md](PRD.md) · Aturan agent: [../AGENTS.md](../AGENTS.md) · Alur kerja: [WORKFLOW.md](WORKFLOW.md)

Proyek ini dikerjakan bergantian/paralel oleh **Claude Code**, **OpenAI Codex**, dan **Google Antigravity**.
Semua terhubung lewat satu repo GitHub; hosting di server **CasaOS** (hanya menjalankan container).

## 1. Tier Tugas & Padanan Model

Setiap task diberi **tier**. Pakai model mana pun di baris tier yang sama — hasilnya setara secara kebutuhan.

| Tier | Jenis pekerjaan | Claude Code | Codex | Antigravity |
|------|-----------------|-------------|-------|-------------|
| **A — Berat** | Arsitektur, skema DB, auth, keamanan, alur status order, payment, review | **Opus** | GPT-Codex, reasoning **high** | **Gemini Pro (High)** |
| **B — Sedang** | Halaman, komponen, CRUD, form, integrasi API, test E2E, deploy | **Sonnet** | GPT-Codex, reasoning **medium** | **Gemini Pro (Low)** atau Claude Sonnet di Antigravity |
| **C — Ringan** | Copywriting, SEO, seed data, terjemahan, dokumen, test sederhana | **Haiku** | Codex mini / reasoning **low** | **Gemini Flash** |

> Gunakan versi terbaru dari tiap keluarga model yang tersedia di alat masing-masing.
> Kolom **Agent saran** di tiap tahap = alat yang paling cocok untuk task itu; alternatif tetap boleh dipakai sesuai tier.

**Kekuatan masing-masing (dasar pemilihan agent saran):**
- **Claude Code** — perencanaan, refactor lintas file, review keamanan, menjaga konsistensi arsitektur.
- **Codex** — task terdefinisi jelas yang bisa jalan di cloud & langsung jadi PR; cocok untuk CRUD & test paralel.
- **Antigravity** — pekerjaan UI/visual: bisa membuka browser bawaan, melihat hasil halaman, dan memperbaiki tampilan.

---

## Tahap 0 — Fondasi  *(± 3–4 hari · berurutan, satu agent)*

Tahap ini **tidak diparalelkan**: semua agent berikutnya bergantung pada hasilnya.

| # | Tugas | Tier | Agent saran | Claude | Codex | Antigravity |
|---|-------|------|-------------|--------|-------|-------------|
| 0.1 | Arsitektur, struktur folder, keputusan teknis (ADR) | A | Claude | Opus | Codex high | Gemini Pro High |
| 0.2 | Skema database Prisma + peran pengguna | A | Claude | Opus | Codex high | Gemini Pro High |
| 0.3 | Design system: token navy–emas, font, komponen dasar | A | Antigravity | Opus | Codex high | Gemini Pro High |
| 0.4 | Setup Next.js + TS + Tailwind + shadcn + lint + script npm | B | Codex | Sonnet | Codex medium | Gemini Pro Low |
| 0.5 | Docker (Dockerfile + docker-compose: app + Postgres + cloudflared + backup) | B | Claude | Sonnet | Codex medium | Gemini Pro Low |
| 0.6 | GitHub Actions CI (lint, typecheck, build) | B | Codex | Sonnet | Codex medium | Gemini Pro Low |
| 0.7 | Layout: Navbar, Footer, tombol WhatsApp | B | Antigravity | Sonnet | Codex medium | Gemini Pro Low |
| 0.8 | Seed kategori layanan (KBLI) & paket contoh | C | Codex | Haiku | Codex low | Gemini Flash |

**Selesai bila:** `docker compose up` jalan lokal, CI hijau, layout tampil dengan tema.

## Tahap 1 — Company Profile  *(± 1–1,5 minggu · bisa paralel)*

| # | Tugas | Tier | Agent saran | Claude | Codex | Antigravity |
|---|-------|------|-------------|--------|-------|-------------|
| 1.1 | Beranda (hero, layanan, keunggulan, alur, testimoni, CTA) | B | Antigravity | Sonnet | Codex medium | Gemini Pro Low |
| 1.2 | Tentang Kami + legalitas (No. SK AHU) | B | Antigravity | Sonnet | Codex medium | Gemini Pro Low |
| 1.3 | Halaman kategori & detail paket (dinamis dari DB) | B | Codex | Sonnet | Codex medium | Gemini Pro Low |
| 1.4 | Kontak + form lead (DB + email) + Google Maps | B | Codex | Sonnet | Codex medium | Gemini Pro Low |
| 1.5 | FAQ, Kebijakan Privasi, S&K | C | Claude | Haiku | Codex low | Gemini Flash |
| 1.6 | Copywriting semua halaman | C | Claude | Haiku | Codex low | Gemini Flash |
| 1.7 | SEO: metadata, sitemap, robots, schema.org | C | Codex | Haiku | Codex low | Gemini Flash |
| 1.8 | Review visual, aksesibilitas, polish | A | Antigravity | Opus | Codex high | Gemini Pro High |

**Paralel:** 1.1 + 1.2 (Antigravity) ‖ 1.3 + 1.4 (Codex) ‖ 1.5 + 1.6 (Claude). Lalu 1.7 → 1.8.
**🚀 Rilis 1** — deploy ke CasaOS.

## Tahap 2 — Auth & Admin Dasar  *(± 1 minggu)*

| # | Tugas | Tier | Agent saran | Claude | Codex | Antigravity |
|---|-------|------|-------------|--------|-------|-------------|
| 2.1 | Auth klien & staf, role, proteksi route (middleware) | A | Claude | Opus | Codex high | Gemini Pro High |
| 2.2 | Layout dashboard admin | B | Antigravity | Sonnet | Codex medium | Gemini Pro Low |
| 2.3 | CRUD layanan & paket | B | Codex | Sonnet | Codex medium | Gemini Pro Low |
| 2.4 | Manajemen lead | B | Codex | Sonnet | Codex medium | Gemini Pro Low |
| 2.5 | Manajemen user & peran staf | B | Codex | Sonnet | Codex medium | Gemini Pro Low |
| 2.6 | Review keamanan auth | A | Claude | Opus | Codex high | Gemini Pro High |

**Urutan:** 2.1 dulu (semua bergantung) → 2.2 ‖ 2.3 ‖ 2.4 ‖ 2.5 → 2.6.

## Tahap 3 — Portal Klien & Order  *(± 1,5–2 minggu)*

| # | Tugas | Tier | Agent saran | Claude | Codex | Antigravity |
|---|-------|------|-------------|--------|-------|-------------|
| 3.1 | State machine status order + service layer | A | Claude | Opus | Codex high | Gemini Pro High |
| 3.2 | Upload dokumen aman (StorageDriver lokal, unduh lewat endpoint berhak akses, validasi) | A | Claude | Opus | Codex high | Gemini Pro High |
| 3.3 | Form order multi-langkah | B | Antigravity | Sonnet | Codex medium | Gemini Pro Low |
| 3.4 | Dashboard klien: order, timeline, unduh hasil | B | Antigravity | Sonnet | Codex medium | Gemini Pro Low |
| 3.5 | Admin kelola order (status, catatan, unggah hasil) | B | Codex | Sonnet | Codex medium | Gemini Pro Low |
| 3.6 | Notifikasi email perubahan status | B | Codex | Sonnet | Codex medium | Gemini Pro Low |
| 3.7 | Cek status order publik via kode | B | Codex | Sonnet | Codex medium | Gemini Pro Low |
| 3.8 | Template email & teks notifikasi | C | Claude | Haiku | Codex low | Gemini Flash |
| 3.9 | Audit akses data klien + log aktivitas | A | Claude | Opus | Codex high | Gemini Pro High |

**Urutan:** 3.1 + 3.2 → (3.3 ‖ 3.4) ‖ (3.5 ‖ 3.6 ‖ 3.7) ‖ 3.8 → 3.9.
**🚀 Rilis 2.**

## Tahap 4 — Konten & Properti  *(± 1 minggu · paralel penuh)*

| # | Tugas | Tier | Agent saran | Claude | Codex | Antigravity |
|---|-------|------|-------------|--------|-------|-------------|
| 4.1 | CMS artikel (rich text, kategori, gambar) | B | Codex | Sonnet | Codex medium | Gemini Pro Low |
| 4.2 | Halaman blog + detail artikel | B | Antigravity | Sonnet | Codex medium | Gemini Pro Low |
| 4.3 | CRUD properti + galeri foto | B | Codex | Sonnet | Codex medium | Gemini Pro Low |
| 4.4 | Listing properti + pencarian & filter | B | Antigravity | Sonnet | Codex medium | Gemini Pro Low |
| 4.5 | CMS testimoni, tim, FAQ | B | Codex | Sonnet | Codex medium | Gemini Pro Low |
| 4.6 | 5–10 artikel awal + meta SEO | C | Claude | Haiku | Codex low | Gemini Flash |

## Tahap 5 — Pembayaran & Laporan  *(± 1 minggu)*

| # | Tugas | Tier | Agent saran | Claude | Codex | Antigravity |
|---|-------|------|-------------|--------|-------|-------------|
| 5.1 | Invoice PDF per order | B | Codex | Sonnet | Codex medium | Gemini Pro Low |
| 5.2 | Transfer manual + konfirmasi admin | B | Codex | Sonnet | Codex medium | Gemini Pro Low |
| 5.3 | Payment gateway (Midtrans/Xendit) + webhook | A | Claude | Opus | Codex high | Gemini Pro High |
| 5.4 | Dashboard statistik direksi | B | Antigravity | Sonnet | Codex medium | Gemini Pro Low |
| 5.5 | Booking jadwal konsultasi | B | Codex | Sonnet | Codex medium | Gemini Pro Low |

## Tahap 6 — QA, Keamanan & Produksi  *(± 4–5 hari)*

| # | Tugas | Tier | Agent saran | Claude | Codex | Antigravity |
|---|-------|------|-------------|--------|-------|-------------|
| 6.1 | Test E2E Playwright (order, upload, status, login) | B | Antigravity | Sonnet | Codex medium | Gemini Pro Low |
| 6.2 | Unit test & perbaikan lint | C | Codex | Haiku | Codex low | Gemini Flash |
| 6.3 | Security review menyeluruh | A | Claude | Opus | Codex high | Gemini Pro High |
| 6.4 | Optimasi performa (Lighthouse ≥ 90) | B | Antigravity | Sonnet | Codex medium | Gemini Pro Low |
| 6.5 | Produksi CasaOS: domain, SSL (Cloudflare Tunnel), backup DB, GA4 | B | Claude | Sonnet | Codex medium | Gemini Pro Low |
| 6.6 | Panduan admin & panduan deploy | C | Claude | Haiku | Codex low | Gemini Flash |

> Security review (6.3) sebaiknya dikerjakan oleh **agent yang berbeda** dari yang menulis kodenya — saling cek.

## Tahap 7 — Lanjutan (opsional)

| Tugas | Tier | Agent saran |
|-------|------|-------------|
| Dwibahasa ID/EN | B + C | Codex (i18n) + Gemini Flash/Haiku (terjemahan) |
| Notifikasi WhatsApp | B | Codex |
| Kalkulator estimasi biaya | B | Antigravity |
| PWA | B | Claude |

---

## Deploy ke CasaOS

CasaOS **hanya menjalankan** container; tidak ada build atau coding di server.

```
Agent (Claude / Codex / Antigravity)
      │  push branch + PR
      ▼
GitHub ── CI: lint, typecheck, build, test
      │  merge ke main
      ▼
GitHub Actions ── build image Docker ──► GitHub Container Registry (ghcr.io)
                                               │  pull
                                               ▼
                         CasaOS: docker-compose (app + Postgres + cloudflared + backup)
                                               │
                         Cloudflare Tunnel ──► domain publik + SSL
```

- Image ditandai `latest` (dari `main`) dan `vX.Y.Z` (dari tag rilis) — rollback cukup ganti tag.
- Update di CasaOS: pull image terbaru (manual dari dashboard, atau otomatis dengan Watchtower).
- Rahasia produksi (`DATABASE_URL`, kunci auth, SMTP) hanya disimpan di CasaOS, tidak di repo.

## Ringkasan Timeline

| Tahap | Durasi | Rilis |
|-------|--------|-------|
| 0 Fondasi | 3–4 hari | — |
| 1 Company Profile | 1–1,5 minggu | **Rilis 1: website live** |
| 2 Auth & Admin | 1 minggu | — |
| 3 Portal Klien & Order | 1,5–2 minggu | **Rilis 2: order online** |
| 4 Konten & Properti | 1 minggu | Rilis 3 |
| 5 Pembayaran & Laporan | 1 minggu | Rilis 4 |
| 6 QA & Produksi | 4–5 hari | **Versi 1.0** |
| **Total** | **± 7–8 minggu** (bisa lebih cepat bila paralel 3 agent) | |

## Yang Dibutuhkan Sebelum Mulai

1. Daftar paket layanan + harga
2. Nomor WhatsApp, email, jam operasional
3. Logo (atau setuju dibuatkan konsep)
4. Domain + akun Cloudflare (untuk tunnel ke CasaOS)
5. Keputusan: fitur properti & payment gateway sejak awal atau menyusul
