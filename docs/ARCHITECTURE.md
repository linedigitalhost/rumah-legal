# Arsitektur — Website App PT Rumah Legal Indonesia

Status: **disetujui untuk Tahap 0** · Keputusan rinci ada di [docs/adr/](adr/).

## 1. Gambaran Besar

Satu aplikasi **Next.js** (monolit modular) melayani tiga area: website publik, portal klien, dan dashboard admin.
Semua berjalan sebagai container di **CasaOS**, dan diakses publik lewat **Cloudflare Tunnel**.

```
                       Internet
                          │
              Cloudflare (DNS, SSL, WAF, redirect .my.id → .com)
                          │  tunnel keluar dari server, tanpa port terbuka
┌─────────────────────────┼──────────────────────────────────────┐
│ CasaOS (docker compose) │                                      │
│                   ┌─────▼──────┐                               │
│                   │ cloudflared│                               │
│                   └─────┬──────┘                               │
│                         │ http://app:3000                      │
│                   ┌─────▼──────────────────────────┐           │
│                   │ app (Next.js, Node 24)         │           │
│                   │  (public) (client) (admin) api │           │
│                   └──┬──────────────┬──────────────┘           │
│                      │              │                          │
│              ┌───────▼─────┐  ┌─────▼──────────────┐           │
│              │ db          │  │ volume /data/files │           │
│              │ PostgreSQL  │  │ dokumen klien,     │           │
│              │ 17          │  │ foto properti      │           │
│              └─────────────┘  └────────────────────┘           │
│                      │                                         │
│              ┌───────▼─────┐                                   │
│              │ backup      │  pg_dump harian + arsip file      │
│              └─────────────┘                                   │
└────────────────────────────────────────────────────────────────┘
        ▲
        │ pull image
ghcr.io/linedigitalhost/rumah-legal  ◄── GitHub Actions (build saat merge ke main)
```

## 2. Keputusan Utama

| # | Keputusan | ADR |
|---|-----------|-----|
| 1 | Next.js App Router + TypeScript strict + Tailwind v4 + shadcn/ui, npm, Node 24 LTS | [0001](adr/0001-stack-aplikasi.md) |
| 2 | Hosting CasaOS (hanya menjalankan container), image di ghcr.io, akses via Cloudflare Tunnel | [0002](adr/0002-hosting-dan-deploy.md) |
| 3 | Autentikasi dengan **Better Auth** (self-hosted, tabel di Postgres kita) | [0003](adr/0003-autentikasi.md) |
| 4 | Dokumen disimpan di **volume lokal** lewat lapisan abstraksi storage; bukan MinIO | [0004](adr/0004-penyimpanan-file.md) |
| 5 | Konvensi data: ID `cuid`, uang dalam rupiah bulat, waktu UTC ditampilkan WITA, kode order | [0005](adr/0005-konvensi-data.md) |
| 6 | Struktur kode berlapis: route → action/handler → service → repository (Prisma) | [0006](adr/0006-struktur-kode.md) |

## 3. Area Aplikasi & Rute

| Area | Rute | Rendering | Akses |
|------|------|-----------|-------|
| Publik | `/`, `/tentang`, `/layanan/[kategori]/[paket]`, `/properti`, `/artikel`, `/kontak`, `/cek-status` | Statis via `"use cache"` + `cacheTag` (Cache Components) | Semua orang |
| Auth | `/masuk`, `/daftar`, `/lupa-sandi` | Dinamis | Tamu |
| Portal klien | `/akun`, `/akun/order`, `/akun/order/[kode]`, `/akun/profil` | Dinamis | `CLIENT` |
| Admin | `/admin`, `/admin/order`, `/admin/layanan`, `/admin/lead`, `/admin/konten`, `/admin/properti`, `/admin/pengguna` | Dinamis | `STAFF` ke atas |
| API | `/api/auth/*`, `/api/files/[id]`, `/api/health`, `/api/webhooks/*` | — | Sesuai endpoint |

URL publik memakai Bahasa Indonesia (baik untuk SEO lokal).

## 4. Peran & Hak Akses

| Kemampuan | CLIENT | STAFF | ADMIN | DIRECTOR | SUPER_ADMIN |
|-----------|:-----:|:-----:|:-----:|:--------:|:-----------:|
| Order & lihat order milik sendiri | ✓ | | | | |
| Lihat & proses order yang ditugaskan | | ✓ | ✓ | lihat | ✓ |
| Lihat semua order | | | ✓ | lihat | ✓ |
| Kelola layanan, harga, konten, properti | | | ✓ | | ✓ |
| Kelola lead | | ✓ | ✓ | lihat | ✓ |
| Statistik & pendapatan | | | ✓ | ✓ | ✓ |
| Kelola pengguna staf & peran | | | | | ✓ |

Pemeriksaan hak akses selalu di **server** (service layer), bukan hanya di tampilan.
Klien hanya bisa membaca order dan dokumen yang `clientId`-nya sama dengan dirinya.

## 5. Alur Order (state machine)

```
DRAFT ──► SUBMITTED ──► VERIFYING ──► IN_PROGRESS ──► COMPLETED
                           │   ▲            │
                           ▼   │            │
                      NEEDS_REVISION        │
                           │                │
   (klien/admin) ──► CANCELLED      REJECTED ◄── (admin, dari SUBMITTED/VERIFYING)
```

| Dari | Ke | Oleh |
|------|----|------|
| DRAFT | SUBMITTED | Klien (setelah semua dokumen wajib diunggah) |
| SUBMITTED | VERIFYING | Staf/Admin |
| VERIFYING | NEEDS_REVISION | Staf/Admin (wajib catatan) |
| NEEDS_REVISION | VERIFYING | Klien (setelah perbaikan) |
| VERIFYING | IN_PROGRESS | Staf/Admin |
| IN_PROGRESS | COMPLETED | Staf/Admin (wajib ada minimal 1 dokumen hasil) |
| SUBMITTED, VERIFYING | REJECTED | Admin (wajib catatan) |
| DRAFT, SUBMITTED | CANCELLED | Klien atau Admin |

Setiap transisi dicatat di `OrderStatusHistory` dan memicu notifikasi email (Tahap 3).
Status pembayaran (`Invoice`) terpisah dari status order.

## 6. Keamanan

- Sesi berbasis cookie `httpOnly`, `secure`, `sameSite=lax`.
- Rate limit untuk login, daftar, lupa sandi, form kontak, dan cek status.
- Validasi semua input dengan **zod** di server.
- File: whitelist tipe (PDF, JPG, PNG, DOCX), maksimum 10 MB, nama file diganti ID acak, tidak pernah disajikan langsung dari folder publik.
- Unduh file selalu lewat `/api/files/[id]` yang mengecek hak akses dulu.
- Header keamanan: CSP, HSTS (dari Cloudflare), `X-Content-Type-Options`, `Referrer-Policy`.
- `ActivityLog` mencatat aksi admin/staf: ubah status, unggah/hapus dokumen, ubah harga, ubah peran.

## 7. Kebutuhan Server CasaOS (perkiraan)

| Sumber daya | Minimum | Disarankan |
|-------------|---------|------------|
| RAM | 2 GB bebas | 4 GB |
| CPU | 2 core | 4 core |
| Disk | 20 GB | 50 GB+ (dokumen & foto bertambah) |
| Arsitektur | amd64 atau arm64 (image dibangun untuk keduanya) | |

Build **tidak** dilakukan di server — hanya menjalankan image jadi.
