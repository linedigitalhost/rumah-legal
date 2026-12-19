# Progress & Serah Terima

Diperbarui oleh setiap agent di akhir pekerjaannya. Format status: `[ ]` belum · `[~]` dikerjakan · `[x]` selesai.

## Sedang Dikerjakan

| Task | Agent | Model | Branch | Mulai |
|------|-------|-------|--------|-------|
| — | — | — | — | — |

> **Tahap 0 selesai (14-12-2026).** Branch bertumpuk `feat/t0.1-arsitektur` → … → `feat/t0.8-seed`, merge berurutan. Tahap 1 boleh dikerjakan paralel sesuai PLANNING.md setelah t0.1–t0.8 masuk `main`.

## Checklist Tahap

### Tahap 0 — Fondasi
- [x] 0.1 Arsitektur & ADR
- [x] 0.2 Skema database Prisma
- [x] 0.3 Design system
- [x] 0.4 Setup Next.js
- [x] 0.5 Docker & docker-compose
- [x] 0.6 CI GitHub Actions
- [x] 0.7 Layout dasar
- [x] 0.8 Seed data

### Tahap 1 — Company Profile
- [x] 1.1 Beranda · [x] 1.2 Tentang Kami · [x] 1.3 Layanan · [x] 1.4 Kontak
- [x] 1.5 FAQ/Privasi/S&K · [x] 1.6 Copywriting · [x] 1.7 SEO · [x] 1.8 Review visual

### Tahap 2 — Auth & Admin
- [x] 2.1 Auth · [x] 2.2 Layout admin · [x] 2.3 CRUD layanan · [x] 2.4 Lead · [x] 2.5 User · [x] 2.6 Review keamanan

### Tahap 3 — Portal Klien & Order
- [x] 3.1 State machine · [x] 3.2 Upload aman · [x] 3.3 Form order · [x] 3.4 Dashboard klien
- [x] 3.5 Admin order · [x] 3.6 Email · [x] 3.7 Cek status · [x] 3.8 Template email · [x] 3.9 Audit akses

### Tahap 4 — Konten & Properti
- [x] 4.1 CMS artikel · [x] 4.2 Blog · [x] 4.3 CRUD properti · [x] 4.4 Listing · [x] 4.5 CMS lain · [x] 4.6 Artikel awal (seluruhnya antigravity)

### Tahap 5 — Pembayaran & Laporan
- [x] 5.1 Invoice · [x] 5.2 Transfer manual · [x] 5.3 Payment gateway · [x] 5.4 Statistik · [x] 5.5 Booking (antigravity)
- [x] 5.6 Audit · [x] 5.7 Ganti ke Duitku · [x] 5.8 Pemulihan pembayaran

### Tahap 6 — QA & Produksi
- [x] 6.1 E2E (#38) · [x] 6.2 Unit test (#36) · [x] 6.3 Security review (#35) · [x] 6.4 Performa (#40) · [x] 6.5 Produksi CasaOS (#37; GA4 ditunda pemilik) · [x] 6.6 Panduan (#39)
- [x] 6.7 Audit dan integrasi Tahap 6

## Log Serah Terima

### 2026-12-19 · T6.5 Tinjauan Kebijakan Privasi · antigravity

- Meninjau keselarasan teks Kebijakan Privasi pada PR #51 (#50) terhadap kode aplikasi serta memeriksa tampilannya pada layar desktop dan ponsel. Status rancangan tetap dipertahankan dan Syarat & Ketentuan tidak diubah; siap ditinjau pemilik.

### 2026-12-19 · T6.5 Kebijakan Privasi · codex

- [x] Selaraskan teks Kebijakan Privasi dengan cara kerja aplikasi (#50). Status rancangan dipertahankan.

### 2026-12-19 · T6.5 Penutupan · claude-code (Opus)
- PR #48 di-merge dan di-deploy; diverifikasi sehat. Izin backup lokal diperketat oleh Codex; `umask 027` disalin ke `docker-compose.yml` repo agar tidak hilang saat sinkronisasi.
- Keputusan pemilik: GA4 ditunda, subdomain staging/sandbox dilewati, berkas di penyimpanan produksi diperlakukan sebagai data pribadi nyata (tidak dihapus). Rincian: `docs/PRODUCTION-READINESS.md`.
- **Perlu perhatian pemilik:** Kebijakan Privasi dan Syarat Ketentuan masih rancangan (Pertanyaan Terbuka #10), sedangkan produksi sudah menyimpan data pribadi nyata. Tinjauan hukum sebaiknya didahulukan.
- Uji pelunasan Duitku wajib lolos sebelum pembayaran online diaktifkan lagi.

### 2026-12-19 · T6.5 Backup luar server, Duitku, dan domain alternatif · claude-code (Opus)
- Backup luar server disiapkan pemilik bersama Codex dan diverifikasi: salinan Google Drive terenkripsi, dapat didekripsi, dan identik dengan salinan lokal. Terjadwal harian pukul 03.00 WITA.
- Duitku **dinonaktifkan** di produksi atas keputusan pemilik (variabel `.env` dijadikan komentar, kunci tidak dihapus). Tidak ada invoice yang menunggu pembayaran online saat dimatikan. Uji pelunasan lewat gateway ditunda.
- `rumahlegal.my.id` dan `www`-nya dialihkan 301 ke `rumahlegal.com` (docs/DOMAIN.md §4).
- Temuan terbuka: log produksi mencatat galat render React "Couldn't find all resumable slots" 3 kali dalam 3 hari. Belum bisa direproduksi.
- Masih terbuka di 6.5: merge dan deploy PR #48, GA4, subdomain staging/sandbox, berkas uji di penyimpanan, serta izin dump lokal (F5).

### 2026-12-15 · T6.5 F2 sumber IP klien · claude-code (Haiku)
- Disetujui pemilik. `clientIp` hanya membaca `cf-connecting-ip` (tanpa fallback `x-forwarded-for`/`x-real-ip`); konfigurasi Better Auth ikut hanya `cf-connecting-ip`. Fungsi dipindah ke `src/lib/client-ip.ts` agar bisa diuji tanpa `server-only`; `rate-limit.ts` me-re-export-nya sehingga pemanggil tidak berubah.
- Tes: `src/lib/client-ip.test.ts` (6 kasus). Lint, typecheck, format, test (84/84), dan build lulus lewat Docker `node:24-slim`.
- Tetap terbuka di 6.5 (HTTPS redirect/HSTS sudah selesai di Cloudflare, sebelumnya): salinan backup di luar server (Google Drive belum tersambung), GA4, domain alternatif dan subdomain, dan bukti pelunasan Duitku. Status 6.5 tetap `[~]`.
- Catatan: di lingkungan tanpa Cloudflare Tunnel, semua klien berbagi bucket `unknown` untuk rate limit. Pastikan aplikasi hanya dapat dijangkau lewat tunnel (docs/DEPLOY.md).

### 2026-12-15 · T6.7 Audit dan integrasi Tahap 6 · claude-code (Opus)
Branch `fix/t6.7-audit-tahap6` dari `main` d6ed89b, menggabungkan PR #41–#46 (6.1–6.6) lalu memperbaiki temuan audit:
1. E2E tidak bisa dijalankan ulang karena SMTP tiruan tidak ada di repo. Kini `e2e/fixtures/mock-smtp.ts` dijalankan otomatis oleh `global-setup.ts` (log dikosongkan setiap run, subjek MIME didekode).
2. E2E masuk CI: job `E2E Playwright` dengan PostgreSQL sementara milik runner dan data sintetis.
3. CSP: zod v4 mencoba `Function("")` di browser untuk deteksi JIT, tercatat sebagai pelanggaran CSP (Best Practices `/kontak` 96). Kini `z` diimpor dari `@/lib/zod` dengan `jitless: true`, dan ESLint melarang impor `zod` langsung. Hasil validasi tidak berubah.
4. `npm audit` 3 high (rantai Prisma CLI, `effect` ≤ 3.22.0) ditutup lewat `overrides` ke `effect` 3.22.6 tanpa upgrade Prisma. `npm audit` kini 0.
5. Laporan 6.3 dikoreksi: callback Duitku menolak tanda tangan palsu sebelum menyentuh database, jadi batas laju tidak diperlukan (F3 menjadi info). F4 selesai.
- Diverifikasi: format, lint, typecheck, unit test (78), build, build:seed; E2E 7/7 lulus terhadap PostgreSQL terisolasi; Lighthouse mobile 7 halaman publik (beranda, layanan, tentang, kontak, artikel, properti, FAQ): Performance 94–95, Accessibility, Best Practices, dan SEO 100; tidak ada pelanggaran CSP di `/` dan `/kontak`.
- Tidak ada deploy atau perubahan produksi. 6.5 tetap `[~]`: HTTPS redirect/HSTS, salinan backup di luar server, GA4, domain alternatif, dan bukti pelunasan Duitku menunggu pemilik.

### 2026-12-15 · T6.1 E2E Playwright (#38) · antigravity (Gemini 4 Hydrogen High)
- Suite Playwright di `e2e/` (7 test): penjaga fail-closed sebelum menyentuh database, login dan 2FA per peran, alur order lengkap (draf, unggah berkas dengan tolakan HTML palsu, perubahan status, isolasi berkas antar-klien, cek status publik), serta invoice dengan transfer manual (terbit, tolak dan terima bukti, PDF).
- Penjaga menolak run bila database bukan loopback atau bukan nama khusus E2E, `STORAGE_DIR` mengarah ke produksi, SMTP bukan loopback, atau Duitku mode produksi.
- Perbaikan bug yang ditemukan: field opsional yang tidak tersimpan di JSON formulir order membuat simpan ulang gagal (`order-form.ts`, dengan unit test).

### 2026-12-15 · T6.2 Unit test dan lint · Codex
- Tambah uji unit untuk normalisasi login, persetujuan daftar, validasi reset sandi dan 2FA, serta endpoint dan penandatanganan cek status Duitku.
- Hapus import router tak terpakai di panel invoice klien. Tidak ada perubahan perilaku aplikasi.

### 2026-12-15 · T6.3 Security review · claude-code (Haiku)
- Review defensif: tidak ada perubahan kode; 6 temuan (1 sedang, 5 rendah/info) dengan keputusan pemilik di `docs/SECURITY-REVIEW.md`. Branch `docs/t6.3-review-keamanan`.

### 2026-12-15 · T6.4 Optimasi performa & pengukuran Lighthouse (#40) · antigravity (Gemini 4 Hydrogen High)
- **Lingkungan & pengaturan ukur (konsisten sebelum/sesudah):**
  - URL & build: production build (`npm run build` / `next start -p 3102`), database lokal terisolasi (`localhost:5439/rumahlegal_e2e` ter-seed 4 kategori/16 paket layanan, 5 FAQ, 1 properti & 1 artikel publik terbit beserta gambar WebP), tanpa menyentuh produksi.
  - Tool & versi: Lighthouse CLI `13.8.0`, `--form-factor=mobile`, `--screenEmulation.mobile=true`, HeadlessChrome `160.0.0.0` (Playwright Chromium `chromium-1259`), kategori `performance, accessibility, best-practices, seo`.
- **Optimasi sempit yang dilakukan:**
  1. Gambar LCP halaman detail artikel ([artikel/[slug]/page.tsx](src/app/(public)/artikel/[slug]/page.tsx)) & galeri properti ([property-gallery-viewer.tsx](src/components/public/property-gallery-viewer.tsx)): memakai `srcSet` WebP responsif (`?w=640 640w`, asli `1200w`) + `sizes`, `width`/`height` eksplisit (menghilangkan `unsized-images`), `fetchPriority="high"`, dan `decoding="async"`.
  2. Skeleton halaman dinamis ([artikel/[slug]/page.tsx](src/app/(public)/artikel/[slug]/page.tsx), [properti/[slug]/page.tsx](src/app/(public)/properti/[slug]/page.tsx), [layanan/[kategori]/page.tsx](src/app/(public)/layanan/[kategori]/page.tsx)): menyelaraskan tinggi hero & blok konten (`min-h-[38rem]`) agar streaming/404 tidak menggeser footer (`CLS = 0`).
  3. Perbaikan aksesibilitas & kontras temuan Lighthouse: menyamakan label akses tautan merek ([logo.tsx](src/components/shared/logo.tsx)), memakai `text-gold-800` pada latar `bg-sand` & struktur `<dl>` valid di [tentang/page.tsx](src/app/(public)/tentang/page.tsx), serta `headingAs="h2"` untuk kartu kategori pada [layanan/page.tsx](src/app/(public)/layanan/page.tsx) ([service-cards.tsx](src/components/public/service-cards.tsx)).
- **Hasil baseline vs sesudah (`Performance` target `>= 90` terpenuhi di seluruh 10 rute: `99–100`):**
  - `/` : Perf `100 → 100`, A11y `100 → 100`, BP `100 → 100`, SEO `100 → 100`, LCP `904 ms → 929 ms`, CLS `0 → 0`.
  - `/layanan` : Perf `100 → 100`, A11y `98 → 100`, BP `100 → 100`, SEO `100 → 100`, LCP `902 ms → 903 ms`, CLS `0 → 0`.
  - `/layanan/legal-perizinan` : Perf `94 → 100`, A11y `100 → 100`, BP `100 → 100`, SEO `91 → 91`, LCP `3060 ms → 906 ms`, CLS `0 → 0`.
  - `/layanan/legal-perizinan/pendirian-pt` : Perf `100 → 100`, A11y `100 → 100`, BP `100 → 100`, SEO `91 → 91`, LCP `903 ms → 910 ms`, CLS `0 → 0`.
  - `/properti` : Perf `100 → 100`, A11y `100 → 100`, BP `100 → 100`, SEO `100 → 100`, LCP `903 ms → 917 ms`, CLS `0 → 0`.
  - `/properti/ruko-strategis-banjarmasin-uji` : Perf `99 → 99`, A11y `100 → 100`, BP `100 → 100`, SEO `92 → 92`, LCP `2052 ms → 1981 ms`, CLS `0 → 0`.
  - `/artikel` : Perf `100 → 99`, A11y `100 → 100`, BP `100 → 100`, SEO `100 → 100`, LCP `903 ms → 1982 ms`, CLS `0 → 0`.
  - `/artikel/panduan-uji-lighthouse-oss` : Perf `95 → 100`, A11y `100 → 100`, BP `100 → 100`, SEO `92 → 92`, LCP `2898 ms → 905 ms`, CLS `0 → 0`.
  - `/tentang` : Perf `100 → 100`, A11y `89 → 100`, BP `100 → 100`, SEO `100 → 100`, LCP `904 ms → 904 ms`, CLS `0 → 0`.
  - `/kontak` : Perf `100 → 100`, A11y `100 → 100`, BP `96 → 96`, SEO `100 → 100`, LCP `903 ms → 904 ms`, CLS `0 → 0`.
- **Gap tersisa (dilaporkan apa adanya):**
  - Rute dinamis ber-`await connection()` di `generateMetadata` (`/layanan/[kategori]`, `/layanan/[kategori]/[paket]`, `/properti/[slug]`, `/artikel/[slug]`) memperoleh skor SEO `91–92` karena metadata Next.js 16 Streaming disisipkan ke `<body>` di luar `<head>` awal (`meta-description` audit). Penghapusan `connection()` pada `generateMetadata` tidak dilakukan di sini karena memengaruhi kompatibilitas build Docker tanpa database.
  - Rute `/kontak` memperoleh Best Practices `96` (`inspector-issues`), dan rute ber-thumbnail pertama yang dingin di cache (`/properti/[slug]`, `/artikel`) sesekali mencatat LCP ~`2.0 s` (`Perf 99`). Pengukuran dilakukan di loopback lokal (`localhost:3102`), bukan di atas jaringan publik melalui Cloudflare Tunnel.
- Diverifikasi: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (70/70 lulus), `npm run build:seed`, dan `npm run build` lulus.

### 2026-12-15 · T6.5 Produksi CasaOS · claude-code (Haiku)
- Verifikasi baca-saja: domain dan TLS, health, backup terjadwal, dan pemulihan dump ke PostgreSQL terpisah lolos. Terbuka: HTTPS redirect/HSTS, salinan backup di luar server, GA4, domain alternatif dan subdomain, dan bukti pelunasan Duitku belum ada (satu invoice uji tercatat lunas lewat tandai-lunas manual). Lihat `docs/PRODUCTION-READINESS.md`. Status 6.5 masih terbuka.

### 2026-12-15 · T6.6 Panduan admin dan deploy · claude-code (Haiku)
- Issue #39. Branch `docs/t6.6-panduan` dari `main` d6ed89b.
- Baru: `docs/PANDUAN-ADMIN.md` (peran, menu, alur order/invoice, pembayaran transfer dan Duitku, booking, lead, konten, dan hal terlarang). Dibuat dari kode dan label tombol yang sebenarnya.
- `docs/DEPLOY.md`: bagian pembayaran Duitku, catatan rollback untuk migrasi Tahap 5 (aditif), pemulihan yang sudah diuji, dan pemeriksaan setelah deploy.
- Belum: panduan pengguna klien. Tidak ada deploy atau perubahan produksi.

### 2026-12-15 · T5.8 Pemulihan pembayaran · Codex
- Admin dapat memeriksa percobaan Duitku terakhir dari invoice (#33). Hanya status lunas dari API Duitku dengan referensi dan nominal yang cocok dapat mengubah invoice. Pemeriksaan dan callback berbagi aturan pelunasan.
- Penggantian dan penolakan bukti transfer membersihkan berkas terdahulu setelah transaksi database selesai. Jika penghapusan storage gagal, metadata dipertahankan untuk investigasi.
- Uji transaksi produksi dan pengisian data resmi masih menunggu kredensial serta materi yang disetujui.

### 2026-12-15 · T5.7 Ganti gateway ke Duitku · claude-code (Sonnet)
Pemilik meminta Midtrans diganti Duitku (POP, https://docs.duitku.com/pop/id/). Branch `feat/t5.7-duitku` di atas `fix/t5.6-audit-tahap5`.
- Env: `DUITKU_MERCHANT_CODE`, `DUITKU_API_KEY`, `DUITKU_IS_PRODUCTION` (bawaan sandbox). Kosong = fitur tersembunyi.
- `createInvoice` dengan tanda tangan HMAC-SHA256 versi 2; klien diarahkan ke `paymentUrl` (hanya `*.duitku.com`), berlaku 24 jam.
- Callback `POST /api/webhooks/duitku` (form-urlencoded): tanda tangan versi 2 (mencakup `resultCode`), merchant code, percobaan bayar, dan nominal diperiksa; idempoten.
- Diverifikasi: format, lint, typecheck, test (69), build, build:seed, uji browser dengan callback tiruan. **Belum** diuji dengan akun sandbox Duitku asli.
- Belum ada: cek status (`transactionStatus`) untuk memulihkan callback yang hilang.

### 2026-12-15 · Audit Tahap 5 · claude-code (Sonnet)
Branch `fix/t5.6-audit-tahap5` di atas `feat/t5.5-booking`. Diperbaiki:
1. Midtrans: membayar lewat percobaan lama (bukan yang terakhir) dibalas 404 sehingga pelunasan tidak tercatat. Kini semua percobaan dikenali.
2. Midtrans: kunci `NEXT_PUBLIC_*` dan CSP ditanam saat build, jadi fitur tidak akan pernah aktif di image dari GitHub. Kini hanya `MIDTRANS_SERVER_KEY` (dibaca saat berjalan) dan klien diarahkan ke halaman Midtrans; tanpa skrip pihak ketiga, CSP tidak dilonggarkan.
3. Statistik bulanan bergeser 16 jam (konversi UTC → WITA terbalik).
4. Invoice bisa terbit atau dibayar untuk order Draf, Ditolak, atau Dibatalkan.
5. Pembayaran ganda atau untuk invoice VOID diabaikan diam-diam; kini dicatat dan admin diberi email.
6. Unggah bukti bayar dan mulai pembayaran kini dibatasi lajunya.
7. Booking: klien bisa memborong semua slot (kini maksimal 3 mendatang) dan membatalkan jadwal yang sudah lewat.
8. PDF: kalimat klaim keabsahan hukum dihapus (belum disetujui pemilik); nama paket panjang dibungkus.

Diverifikasi: format, lint, typecheck, test (68), build, build:seed, serta uji browser pada image produksi dengan database uji (webhook tiruan, batas booking, PDF, 390px).

Belum: uji dengan akun sandbox Midtrans asli; berkas bukti bayar lama/ditolak tidak dihapus dari storage (perlu kebijakan retensi); `npm audit` 3 high (Prisma CLI) tidak berubah.

### 2026-12-15 · Serah terima Audit Tahap 5 · antigravity → claude-code
Seluruh fitur Tahap 5 (`5.1`–`5.5`) selesai dikerjakan berurutan pada branch bertumpuk berikut (semua PR terbuka, **belum di-merge** ke `main`):
1. `feat/t5.1-invoice` ([PR #27](https://github.com/linedigitalhost/rumah-legal/pull/27)) — dependensi baru: `pdf-lib`.
2. `feat/t5.2-transfer-manual` ([PR #28](https://github.com/linedigitalhost/rumah-legal/pull/28)) — migrasi tambah `20261215023000_add_invoice_proof_rejection_note`.
3. `feat/t5.3-payment-gateway` ([PR #29](https://github.com/linedigitalhost/rumah-legal/pull/29)) — **Tier A** (Midtrans Snap sandbox & `POST /api/webhooks/midtrans`).
4. `feat/t5.4-statistik` ([PR #30](https://github.com/linedigitalhost/rumah-legal/pull/30)) — grafik CSS/SVG murni, tanpa dependensi baru.
5. `feat/t5.5-booking` ([PR #31](https://github.com/linedigitalhost/rumah-legal/pull/31)) — migrasi tambah `20261215040000_add_booking_slots`.

**Fokus audit yang disarankan untuk `claude-code`:**
- Tinjauan khusus **Tier A** pada `PR #29` (`src/app/api/webhooks/midtrans/route.ts`, `src/server/services/midtrans.service.ts`, `src/lib/midtrans.ts`, CSP kondisional di `next.config.ts`).
- Pemeriksaan race/ownership/RBAC pada PDF invoice (`/api/invoices/[id]/pdf`), bukti bayar (`/api/files/[id]`), serta constraint `Booking.activeSlotId` (`20261215040000_add_booking_slots`).
- Bila ada perbaikan lanjutan, buat branch `fix/t5.6-audit-tahap5` di atas `feat/t5.5-booking` agar seluruh rangkaian 5.1–5.5 ikut teraudit sebelum merge berurutan (atau squash) ke `main`.
- **Catatan lokal:** `npm run format:check`, `lint`, `typecheck`, `npm test` (67/67), `build:seed`, dan `build` terakhir lulus bersih di `feat/t5.5-booking` tanpa `.env` sementara; server uji/DB uji tidak ditinggalkan berjalan.

### 2026-12-15 · T5.5 · antigravity (Gemini 4 Hydrogen High)
- Selesai: migrasi tambah skema booking (`BookingKind`, `BookingStatus`, `BookingSlot`, `Booking`) dengan migrasi `20261215040000_add_booking_slots`, validasi WITA `Asia/Makassar` ([booking.ts](src/lib/validation/booking.ts), [booking.test.ts](src/lib/validation/booking.test.ts)), builder & pengirim notifikasi email booking ([booking-notifications.ts](src/lib/booking-notifications.ts), [booking-notifications.test.ts](src/lib/booking-notifications.test.ts), [booking-notify.ts](src/server/services/booking-notify.ts)), layanan booking transaksional ([booking.service.ts](src/server/services/booking.service.ts)), kelola slot & pembatalan di `/admin/booking` ([page.tsx](src/app/(admin)/admin/booking/page.tsx), [actions.ts](src/app/(admin)/admin/booking/actions.ts), [admin-booking-manager.tsx](src/components/admin/booking/admin-booking-manager.tsx)), portal pemesanan klien `/akun/booking` ([page.tsx](src/app/(client)/akun/booking/page.tsx), [actions.ts](src/app/(client)/akun/booking/actions.ts), [client-booking-board.tsx](src/components/client/booking/client-booking-board.tsx)) beserta tautan menu akun (`akun/layout.tsx`) & sidebar admin (`nav-config.ts`), serta label `booking_*` di `/admin/aktivitas`.
- Integritas slot & aturan: aturan **1 slot = 1 pemesan aktif** dijaga ganda lewat lock baris `SELECT ... FOR UPDATE` pada `BookingSlot` **dan** constraint unik PostgreSQL pada kolom `Booking.activeSlotId` (`@unique`, bernilai `slotId` saat `CONFIRMED` dan `NULL` saat `CANCELLED`), sehingga pembatalan otomatis membuka slot kembali tanpa balapan; seluruh waktu diformat dalam WITA (`Asia/Makassar`).
- Keamanan & hak akses: hanya `ADMIN`/`SUPER_ADMIN` yang membuka/menutup slot atau membatalkan booking siapa saja; `DIRECTOR` hanya melihat `/admin/booking`; `STAFF` ditolak dari `/admin/booking`; klien hanya dapat memesan slot terbuka di masa depan dan hanya boleh membatalkan booking miliknya sendiri (`booking.clientId === actor.id`).
- Diverifikasi: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (67/67 lulus), `npm run build:seed`, `npm run build` lulus; `prisma migrate diff --exit-code` bersih; uji PostgreSQL membuktikan duplikasi `activeSlotId` ditolak kode `23505`; uji browser (`http://localhost:3100` + `t5db` + MockSMTP): admin buka slot `Konsultasi` & `Survei Properti` (WITA) -> `client1` pesan Slot A -> `client2` tak melihat Slot A & pesan Slot B -> `client1` batal Slot A -> Slot A kembali tersedia -> admin batal Slot B -> MockSMTP menerima 3 email WITA (2 konfirmasi, 1 pembatalan) -> `ActivityLog` lengkap -> `DIRECTOR` baca saja -> `STAFF` ditolak -> mobile `390x844` tanpa overflow.
- Rangkaian branch Tahap 5 (bertumpuk, PR terbuka dan belum di-merge ke `main`): `feat/t5.1-invoice` → `feat/t5.2-transfer-manual` → `feat/t5.3-payment-gateway` (Tier A) → `feat/t5.4-statistik` → `feat/t5.5-booking`.

### 2026-12-15 · T5.4 · antigravity (Gemini 4 Hydrogen High)
- Selesai: halaman statistik baca saja `/admin/statistik` ([page.tsx](src/app/(admin)/admin/statistik/page.tsx), [stats-charts.tsx](src/components/admin/stats/stats-charts.tsx)), layanan agregasi server ([stats.service.ts](src/server/services/stats.service.ts)), helper jendela 6 bulan zona waktu WITA `Asia/Makassar` ([stats.ts](src/lib/stats.ts), [stats.test.ts](src/lib/stats.test.ts)), serta aktivasi menu `Statistik` untuk `ADMIN`, `DIRECTOR`, dan `SUPER_ADMIN` di [nav-config.ts](src/components/admin/nav-config.ts).
- Visualisasi & aturan: tanpa dependensi chart tambahan — menggunakan grafik batang horizontal CSS untuk distribusi seluruh status order (`OrderStatus`) serta grafik kolom SVG responsif + ringkasan angka `tabular-nums` untuk pendapatan invoice `PAID` per bulan (tanpa PPN) dan jumlah lead per bulan.
- Keamanan & hak akses: `getAdminStatistics()` dan `/admin/statistik` menegakkan `requireRole(["ADMIN", "DIRECTOR", "SUPER_ADMIN"], "/admin/statistik")` (mode baca saja; `STAFF` dan `CLIENT` ditolak/dialihkan keluar).
- Diverifikasi: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (63/63 lulus), `npm run build:seed`, `npm run build` lulus; uji browser (`http://localhost:3100` + `t5db`): buat lead uji `/kontak`, KPI & 3 grafik `/admin/statistik` sesuai angka riil (`2` order `Diajukan`, `Rp 7.000.000` dari `2` invoice `PAID`, `1` lead), `DIRECTOR` akses baca saja, `STAFF` & `CLIENT` ditolak, serta mobile `390x844` tanpa horizontal overflow.
- Branch: `feat/t5.4-statistik` bertumpuk di atas `feat/t5.3-payment-gateway`; lanjut ke `feat/t5.5-booking`.

### 2026-12-15 · T5.3 · antigravity (Gemini 4 Hydrogen High) · [Tier A]
- Selesai: integrasi pembayaran online Midtrans Snap mode sandbox ([midtrans.ts](src/lib/midtrans.ts), [midtrans-config.ts](src/server/services/midtrans-config.ts), [midtrans.service.ts](src/server/services/midtrans.service.ts)), action klien `initiateOnlinePaymentAction` di [invoice-actions.ts](src/app/(client)/akun/order/invoice-actions.ts), tombol kondisional `Bayar Online (Midtrans)` + Snap script lazy-load di [client-invoices-panel.tsx](src/components/client/order/client-invoices-panel.tsx), endpoint webhook terverifikasi `POST /api/webhooks/midtrans` ([route.ts](src/app/api/webhooks/midtrans/route.ts)), dokumentasi variabel lingkungan (`MIDTRANS_IS_PRODUCTION`, `MIDTRANS_SERVER_KEY`, `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`) di `.env.example`, penyesuaian CSP kondisional di `next.config.ts`, serta label log gateway di `/admin/aktivitas`.
- Keputusan & aturan: tanpa `MIDTRANS_SERVER_KEY` & `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`, fitur pembayaran online dan skrip Snap disembunyikan penuh (`enabled: false`), CSP tetap terkunci ke `'self'`, dan webhook merespons `503`. Status lunas **hanya** diubah oleh webhook terverifikasi, bukan redirect atau callback Snap browser.
- Keamanan & idempoten: `POST /api/webhooks/midtrans` memvalidasi skema via Zod, memeriksa tanda tangan SHA-512 secara constant-time (`crypto.timingSafeEqual`), mengunci baris `Invoice` (`FOR UPDATE`) berdasarkan pasangan nomor invoice (`INV/RLI/YYYY/MM/NNNN`) + `gatewayRef` (`order_id` Midtrans) + `custom_field1`, memeriksa kesesuaian nominal bulat `gross_amount`, mengabaikan notifikasi berulang dengan idempoten (`200 { idempotent: true }`), mengirim satu email Kwitansi saat `ISSUED → PAID`, dan mencatat log `invoice.gateway_*` di `ActivityLog`.
- Diverifikasi: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (60/60 lulus termasuk uji tanda tangan/nominal/parser di [midtrans.test.ts](src/lib/midtrans.test.ts)), `npm run build:seed`, `npm run build` lulus; uji integrasi & browser (`http://localhost:3100` + `t5db` + MockSMTP): mode tanpa kunci menyembunyikan tombol/skrip & webhook `503`, mode sandbox menampilkan tombol & menolak bypass `?transaction_status=settlement`, penangan error kunci uji berjalan bersih, webhook tiruan menolak tanda tangan palsu (`403`), nominal salah (`422`), `order_id` asing (`404`), melunasi `INV/RLI/2026/12/0003` (`200`), membalas replay (`200 idempotent: true`), mengirim 1 email Kwitansi di MockSMTP, Kwitansi PDF `200`, `ActivityLog` menampilkan `Sistem / Anonim`, serta mobile `390x844` tanpa overflow.
- Catatan Tier A: PR bertanda Tier A untuk ditinjau agent lain sebelum merge ke `main`. Branch: `feat/t5.3-payment-gateway` bertumpuk di atas `feat/t5.2-transfer-manual`; lanjut ke `feat/t5.4-statistik`.

### 2026-12-15 · T5.2 · antigravity (Gemini 4 Hydrogen High)
- Selesai: pengelolaan rekening bank tujuan transfer di `Setting["payment.bankAccounts"]` ([bank-account.service.ts](src/server/services/bank-account.service.ts), [actions.ts](src/app/(admin)/admin/pembayaran/actions.ts), [bank-accounts-manager.tsx](src/components/admin/payments/bank-accounts-manager.tsx)), halaman admin `/admin/pembayaran` ([page.tsx](src/app/(admin)/admin/pembayaran/page.tsx)) beserta aktivasi menu `Pembayaran` di `nav-config.ts`, unggah bukti transfer klien di `/akun/order/[kode]` ([client-invoices-panel.tsx](src/components/client/order/client-invoices-panel.tsx), [invoice-actions.ts](src/app/(client)/akun/order/invoice-actions.ts)), verifikasi bukti (`Tandai Lunas` & `Tolak Bukti` dengan alasan) di `/admin/pembayaran` & `/admin/order/[id]` ([payment-verification-controls.tsx](src/components/admin/payments/payment-verification-controls.tsx), [invoice-actions.ts](src/app/(admin)/admin/order/invoice-actions.ts)), migrasi tambah `Invoice.proofRejectionNote` (`20261215023000_add_invoice_proof_rejection_note`), serta notifikasi email saat invoice terbit, pembayaran lunas, bukti ditolak, dan unggah bukti baru ([invoice-notifications.ts](src/lib/invoice-notifications.ts), [invoice-notify.ts](src/server/services/invoice-notify.ts)).
- Keputusan & aturan: nomor rekening tujuan tidak pernah dikarang — bila `payment.bankAccounts` kosong, portal klien menampilkan ajakan menghubungi admin sebelum transfer (`/kontak`); berkas bukti transfer memakai `detectDocumentMime` dan batas 10 MB ke storage `PRIVATE`; penolakan bukti menghapus tautan `proofFileId` lama dan menyimpan `proofRejectionNote` hingga bukti diterima.
- Keamanan & hak akses: `getDownloadableFile()` di [document-core.ts](src/server/services/document-core.ts) mengizinkan unduh bukti bayar (`Invoice.proofFileId`) hanya untuk `ADMIN`, `SUPER_ADMIN`, `DIRECTOR`, atau `CLIENT` pemilik order (`STAFF` & klien lain `404`, tamu `401`) dengan `Cache-Control: private, no-store`; hanya `ADMIN`/`SUPER_ADMIN` yang dapat mengelola rekening bank, menandai `PAID`, atau menolak bukti (`DIRECTOR` baca saja di `/admin/pembayaran`); log `payment.bank_*`, `invoice.upload_proof`, `invoice.reject_proof`, `invoice.mark_paid`, dan `invoice.download_proof` tercatat di `ActivityLog` dengan nomor rekening disamarkan.
- Diverifikasi: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (55/55 lulus), `npm run build:seed`, `npm run build` lulus; uji browser (`http://localhost:3100` + `t5db` + MockSMTP): pesan rekening kosong -> penolakan `bukti-palsu.html` -> unggah `bukti-transfer.jpg` (`200`) -> `client2` & `STAFF` mendapat `404` untuk berkas bukti & `STAFF` ditolak dari `/admin/pembayaran` -> admin tambah `Bank Mandiri` & tolak bukti dengan alasan -> email penolakan diterima MockSMTP & tampil di `client1` -> unggah ulang -> admin `Tandai Lunas` -> email pelunasan diterima MockSMTP -> kwitansi PDF `200`, `DIRECTOR` baca saja, `ActivityLog` lengkap, serta `390x844` tanpa horizontal overflow.
- Branch: `feat/t5.2-transfer-manual` bertumpuk di atas `feat/t5.1-invoice`; lanjut ke `feat/t5.3-payment-gateway`.

### 2026-12-15 · T5.1 · antigravity (Gemini 4 Hydrogen High)
- Selesai: pengelolaan Invoice per order untuk admin (`ADMIN`, `SUPER_ADMIN`) & mode lihat `DIRECTOR` di `/admin/order/[id]` ([order-invoices-panel.tsx](src/components/admin/orders/order-invoices-panel.tsx), [invoice-actions.ts](src/app/(admin)/admin/order/invoice-actions.ts)), tampilan tagihan non-draf klien di `/akun/order/[kode]` ([client-invoices-panel.tsx](src/components/client/order/client-invoices-panel.tsx)), generator nomor urut atomik `INV/RLI/YYYY/MM/NNNN` via `Counter` (`invoice:YYYY-MM`, zona waktu WITA) yang aman dari balapan di [invoice.service.ts](src/server/services/invoice.service.ts), siklus `DRAFT → ISSUED → PAID/VOID` ([invoice.ts](src/lib/invoice.ts)), validasi [invoice.ts](src/lib/validation/invoice.ts), serta pembuatan & pengunduhan PDF A4 (`pdf-lib`) lewat `GET /api/invoices/[id]/pdf`.
- Keputusan & aturan: nominal awal terisi dari `Order.priceSnapshot`, dapat diubah saat draf dan wajib `> 0`; jatuh tempo bawaan 7 hari WITA; tanpa PPN; pembatalan memakai `VOID` (tidak menghapus record); identitas perusahaan pada PDF diambil dari `src/lib/site.ts` tanpa mengarang NIB/NPWP. Dependensi baru: `pdf-lib`.
- Keamanan & hak akses: setiap action, service, dan route memeriksa `requireRole` + 2FA; PDF di `/api/invoices/[id]/pdf` dikirim dengan `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`, dan `attachment` hanya untuk `ADMIN`/`SUPER_ADMIN` atau `CLIENT` pemilik order non-draf (`DIRECTOR` dan `STAFF` mendapat `403`, klien lain/draf `404`, tamu `401`); aktivitas dicatat di `ActivityLog` beserta labelnya di `/admin/aktivitas`.
- Diverifikasi: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (50/50 lulus), `npm run build:seed`, `npm run build` lulus; uji browser (`http://localhost:3100` + `t5db`): tamu `401`, admin buat/edit draf `INV/RLI/2026/12/0001` (`Rp 4.250.000`), terbitkan & void `INV/RLI/2026/12/0002`, terbitkan `0001`, unduh PDF terverifikasi A4, audit log lengkap, `client1` unduh PDF `200`, `client2` `404`, `STAFF` tanpa panel & `403` PDF, `DIRECTOR` lihat saja tanpa mutasi/unduh & `403` PDF, serta mobile `390px` tanpa horizontal overflow.
- Branch: `feat/t5.1-invoice` bertumpuk di atas `main`; lanjut ke `feat/t5.2-transfer-manual`.


### 2026-12-14 · Serah terima Tahap 5 (5.1–5.5) · claude-code → antigravity
Pemilik meminta seluruh Tahap 5 dikerjakan dalam satu perintah, **tetap berurutan**: 5.1 → 5.2 → 5.3 → 5.4 → 5.5.

**Persetujuan pemilik (tidak perlu bertanya lagi):**
- Keputusan produk di bawah disetujui. Untuk hal lain yang belum diputuskan, pilih yang paling aman, catat di Pertanyaan Terbuka, lalu lanjut.
- Boleh menambah dependensi yang diperlukan (sebutkan alasannya di PR) dan migrasi Prisma yang **hanya menambah** (tanpa menghapus atau mengubah arti kolom lama).
- Boleh commit, push branch, dan membuat PR. GitHub Issue tidak wajib untuk tahap ini.

**Tidak termasuk persetujuan:** merge ke `main`, deploy, mengubah apa pun di `/DATA/AppData/rumah-legal/` atau container produksi (mesin ini juga server produksi), membuat akun di layanan luar, memakai kunci atau mode pembayaran asli, dan menghapus data.

**Aturan urutan:**
- Satu branch per task, bertumpuk: `feat/t5.1-invoice` (sudah ada) → `feat/t5.2-transfer-manual` → `feat/t5.3-payment-gateway` → `feat/t5.4-statistik` → `feat/t5.5-booking`.
- Lanjut hanya setelah `format:check`, `lint`, `typecheck`, `test`, `build`, `build:seed` lulus, alur diuji di browser dengan database uji terpisah, `docs/PROGRESS.md` dicentang dengan entri log, commit, dan push. Bila tidak bisa diluluskan, **berhenti** dan catat di log.
- Node tidak terpasang di host; jalankan npm lewat Docker `node:24-slim`.
- Aturan lapisan, zod di server, cek sesi **dan** peran (termasuk kepemilikan data klien), serta `recordActivity` berlaku untuk semua task.

**5.1 Invoice (C-06):** `ADMIN`/`SUPER_ADMIN` menerbitkan invoice per order; nominal awal dari `priceSnapshot`, boleh diubah, harus > 0; tidak terbit otomatis. Nomor `INV/RLI/YYYY/MM/NNNN` lewat `Counter` dan aman dari balapan. Jatuh tempo default 7 hari. Tanpa PPN (status PKP belum diketahui). Status `DRAFT → ISSUED → PAID/VOID`; batalkan dengan `VOID`, jangan hapus. PDF diunduh admin dan klien pemilik order saja; `DIRECTOR` hanya melihat. Identitas perusahaan dari data yang ada; jangan mengarang NIB, NPWP, atau alamat.

**5.2 Transfer manual (C-06):** rekening tujuan disimpan di `Setting` dan diisi admin. **Jangan mengarang nomor rekening**; bila kosong, tampilkan ajakan menghubungi kami. Klien mengunggah bukti ke penyimpanan privat dengan validasi yang sama seperti dokumen order. Hanya admin yang menandai `PAID` atau menolak dengan alasan. Kirim email pada terbit, diterima, dan ditolak.

**5.3 Payment gateway:** Midtrans Snap mode sandbox, kunci lewat env (tambahkan ke `.env.example`). Tanpa kunci, fitur tersembunyi. Webhook wajib memeriksa tanda tangan, nominal, dan nomor invoice, idempoten, dan tidak mempercayai redirect dari browser. Uji dengan webhook tiruan. Tier A: tandai di PR agar ditinjau agent lain sebelum merge.

**5.4 Statistik (A-07):** order per status, pendapatan `PAID` per bulan, dan lead per bulan untuk `ADMIN`, `SUPER_ADMIN`, `DIRECTOR` (baca saja). Grafik CSS/SVG tanpa dependensi baru.

**5.5 Booking (C-07):** model baru (migrasi tambah). Admin membuka slot, klien memesan dan membatalkan miliknya sendiri. Satu slot satu pemesan, dijaga di database. Waktu ditampilkan dalam WITA (`Asia/Makassar`). Notifikasi email.

**Selesai bila:** kelima task dicentang, tiap branch ter-push, dan PR dibuat (belum di-merge).

### 2026-12-14 · Audit Tahap 4 · claude-code (Sonnet)
- Branch `fix/t4.7-audit-tahap4` (di atas `feat/t4.6-artikel-awal`, sehingga memuat seluruh 4.1–4.6). Hasil Antigravity lulus lint, typecheck, format, test, dan build sebelum diperbaiki.
- Diperbaiki: harga "1.500.000,00" tersimpan 100 kali lipat; filter kota "Banjar" ikut menampilkan Banjarmasin/Banjarbaru; foto/sampul yang dihapus atau diganti tetap bisa dibuka lewat tautannya (kini dihapus bila tak dipakai lagi, termasuk unggahan galeri yang gagal); artikel bercatatan `[Perlu verifikasi ...]` bisa diterbitkan (kini ditolak); tombol editor tidak mengikuti posisi kursor; isi artikel tanpa batas ukuran; gambar isi dari situs lain diterima tetapi diblokir CSP; penanda markdown ikut ke JSON-LD.
- Optimasi: versi 640px dibuat saat unggah dan dipakai di kartu, avatar, dan galeri (`/api/files/<id>?w=640`); gambar dimuat malas (lazy).
- Diverifikasi: lint, typecheck, format, build, build:seed, unit test; image Docker produksi dibangun dan diuji di browser (CMS artikel, properti, tim, akses staf/tamu, 390px) serta uji ulang alur order dan dokumen privat. Stack yang berjalan di server tidak disentuh.
- Belum: gambar yang diunggah lalu formulirnya tidak disimpan masih tertinggal di penyimpanan; `npm audit` 3 temuan high dari Prisma CLI.

### 2026-12-14 · T4.6 · antigravity (Gemini 4 Hydrogen High)
- Selesai: 7 artikel awal berbahasa Indonesia formal sesuai `docs/COPYWRITING.md` di `prisma/seed/articles.ts` lengkap dengan kategori (`Perizinan Usaha`, `Hukum Bisnis`, `Perpajakan`, `Properti`), `contentJson` Tiptap, `contentHtml` aman, `seoTitle`, dan `seoDescription`, dijalankan idempoten di `prisma/seed.ts` (selalu dibuat sebagai draf `isPublished: false`, tidak menimpa artikel yang sudah ada kecuali `SEED_FORCE_UPDATE=true`, serta dilewati bila belum ada user `SUPER_ADMIN`).
- Kompatibilitas bundel produksi (`dist/seed.mjs`): memisahkan utilitas node Tiptap murni (`renderTiptapNodesHtml`, `extractArticlePlainText`, validasi URL) ke `src/lib/article-nodes.ts` (tanpa impor CJS `sanitize-html`/`postcss`), sehingga `npm run build:seed` menghasilkan `dist/seed.mjs` yang langsung dapat dijalankan dengan `node --env-file=.env dist/seed.mjs` tanpa error dynamic `require("path")`. `src/lib/article-content.ts` tetap menjalankan `sanitize-html` penuh untuk semua input CMS di runtime aplikasi.
- Kepatuhan copywriting: tidak mengarang angka pasal, tarif pajak/PNBP, atau tenggat hari pasti; bagian yang perlu konfirmasi sebelum penayangan ditandai eksplisit dengan blok `[Perlu verifikasi sebelum terbit: ...]`.
- Diverifikasi: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (41/41 lulus, termasuk uji validasi & copywriting `article-seed.test.ts`), `npm run build:seed`, `npm run db:seed` (2x) + `node --env-file=.env dist/seed.mjs` (idempoten: `created: 0, updated: 0, skipped: 7`), `npm run build` lulus; uji browser di `http://localhost:3100` memastikan ke-7 draf tampil di `/admin/konten?status=draf` milik penulis `Super Admin` lengkap di editor Tiptap & SEO, tetap terisolasi dari `/artikel`, `/artikel/[slug]` (404), dan `/sitemap.xml`, serta tampilan mobile 390px rapi tanpa horizontal overflow.
- Rangkaian branch Tahap 4 (bertumpuk, siap review & merge berurutan ke `main`):
  `feat/t4.1-cms-artikel` → `feat/t4.2-blog` → `feat/t4.3-crud-properti` → `feat/t4.4-listing-properti` → `feat/t4.5-cms-konten` → `feat/t4.6-artikel-awal`.


### 2026-12-14 · T4.5 · antigravity (Gemini 4 Hydrogen High)
- Selesai: CMS Testimoni (`/admin/konten/testimoni`), Tim (`/admin/konten/tim`), dan FAQ (`/admin/konten/faq`), mengaktifkan seluruh tab navigasi di `src/components/admin/content/content-nav.tsx` (`ready: true`), skema validasi `src/lib/validation/content.ts`, layanan server `src/server/services/content-admin.service.ts`, serta dukungan foto WebP untuk testimoni di `/` dan tim di `/tentang`.
- Keamanan & integritas konten: setiap halaman, action, dan service memeriksa `requireRole(["ADMIN", "SUPER_ADMIN"])` + 2FA, memvalidasi ID (`isValidRecordId`) dan kepemilikan `photoId` publik (`ensurePublicImageExists`), menggunakan `SafeMarkdown` (komponen React murni tanpa HTML mentah) pada `/faq`, mempertahankan nilai `<select>` dengan `usePreservedActionState`, memanggil `updateTag(CONTENT_TAG)` setelah simpan/hapus, mencatat seluruh perubahan ke `ActivityLog` beserta labelnya di `/admin/aktivitas`, dan tidak mengarang testimoni/nama tim/foto di seed.
- Diverifikasi: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (40/40 lulus), `npm run build` lulus; uji browser di `http://localhost:3100` (5 tab `/admin/konten` aktif, tambah/edit/hapus Testimoni berfoto WebP langsung tercermin di `/` lewat `CONTENT_TAG`, nilai `<select>` rating bertahan setelah simpan, tambah/hapus Anggota Tim langsung tercermin di `/tentang`, FAQ dengan markdown & payload `<script>` dirender aman sebagai teks biasa di `/faq`, log aktivitas lengkap, `STAFF` ditolak dari seluruh rute konten, dan tampilan 390px tanpa horizontal overflow).
- Branch: `feat/t4.5-cms-konten` bertumpuk di atas `feat/t4.4-listing-properti`; lanjut ke `feat/t4.6-artikel-awal`.


### 2026-12-14 · T4.4 · antigravity (Gemini 4 Hydrogen High)
- Selesai: listing properti publik `/properti` (pencarian kata kunci, filter kota, penawaran jual/sewa, tipe properti, rentang harga Rupiah, paginasi dengan `clampPage`, validasi query URL `publicPropertyQuerySchema` via `zod`) dan detail properti `/properti/[slug]` (galeri foto interaktif `PropertyGalleryViewer`, deskripsi markdown aman via `SafeMarkdown` tanpa HTML mentah, spesifikasi & sertifikat), tautan `Properti` di `mainNav` (header, menu mobile, dan footer), serta `/sitemap.xml`.
- Privasi, SEO & cache (`src/server/services/properties.ts`, `src/lib/structured-data.ts`): query publik selalu menyaring `isPublished: true`, mengubah `price` `BigInt` menjadi string sebelum dikirim ke client/cache, dan **tidak pernah** memilih kolom `address`, `latitude`, maupun `longitude` — halaman publik maupun JSON-LD `RealEstateListing` (`propertyLd`) hanya menampilkan `city` dan `district`; metadata SEO + Open Graph + canonical memakai foto galeri pertama; menggunakan `await connection()` + `"use cache"` + `cacheTag(PROPERTIES_TAG)` sehingga publish/unpublish dari `/admin/properti` langsung memperbarui tampilan publik.
- Diverifikasi: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (37/37 lulus), `npm run build` lulus; uji browser di `http://localhost:3100` (menu & footer ke `/properti`, filter cocok/kosong/parameter URL acak `?halaman=999999&hargaMin=abc&tipe=XXX` aman tanpa 500, pergantian foto galeri di `/properti/[slug]`, audit HTML & JSON-LD memastikan alamat lengkap dan koordinat tidak bocor, isolasi draf 404 + `/sitemap.xml` + cache invalidation saat tarik ke draf & terbitkan ulang, serta tampilan mobile 390px tanpa horizontal overflow).
- Branch: `feat/t4.4-listing-properti` bertumpuk di atas `feat/t4.3-crud-properti`; lanjut ke `feat/t4.5-cms-konten`.


### 2026-12-14 · T4.3 · antigravity (Gemini 4 Hydrogen High)
- Selesai: CRUD properti & galeri admin (`/admin/properti`, `/admin/properti/baru`, `/admin/properti/[id]`), aktivasi menu `Properti` (`ready: true` di `src/components/admin/nav-config.ts`), label enum properti (`src/lib/labels.ts`), validasi `zod` (`src/lib/validation/property.ts`), serta layanan admin properti (`src/server/services/property-admin.service.ts`).
- Keamanan & integritas data: setiap halaman, action, dan service mewajibkan `requireRole(["ADMIN", "SUPER_ADMIN"])` + 2FA, memvalidasi ID (`isValidRecordId`), mengubah `Property.price` bertipe `BigInt` menjadi string sebelum dikirim ke client component (`bigintToString`), menonaktifkan listing publik lewat `isPublished: false` (bukan hapus permanen, ADR 0005), mencatat `property.*` dan `property_image.*` di `ActivityLog` beserta labelnya di `/admin/aktivitas` (tanpa alamat lengkap), dan menolak SVG/file non-JPG/PNG pada galeri foto WebP (`uploadPublicImage`). Alamat lengkap dan koordinat ditandai khusus sebagai catatan internal.
- Diverifikasi: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (36/36 lulus, termasuk uji harga `BigInt` properti), `npm run build` lulus; uji browser di `http://localhost:3100` (admin 2FA buat properti `Rp 4.500.000.000`, penolakan `malicious.svg`, unggah & ubah urutan/alt + hapus foto galeri WebP, `<select>` tidak ter-reset saat simpan via `usePreservedActionState`, terbit/tarik ke draf, log aktivitas lengkap tanpa alamat lengkap, `STAFF` ditolak dari `/admin/properti`, dan tampilan mobile 390px tanpa horizontal overflow).
- Branch: `feat/t4.3-crud-properti` bertumpuk di atas `feat/t4.2-blog`; lanjut ke `feat/t4.4-listing-properti`.


### 2026-12-14 · T4.2 · antigravity (Gemini 4 Hydrogen High)
- Selesai: halaman blog publik `/artikel` (daftar artikel terbit, filter kategori, paginasi dengan `clampPage`, validasi query URL via `zod`) dan `/artikel/[slug]` (detail artikel dengan sampul WebP, konten HTML tersanitasi dari server, artikel terkait, CTA konsultasi), tautan `Artikel` pada navigasi utama (`src/lib/site.ts`, otomatis ikut di `MobileNav` & `SiteFooter`), serta entri artikel terbit di `/sitemap.xml`.
- Cache, SEO & isolasi draf (`src/server/services/articles.ts`, `src/lib/seo.ts`, `src/lib/structured-data.ts`): mengikuti pola `catalog.ts` (`await connection()` dalam `<Suspense>` + `"use cache"` + `cacheTag(ARTICLES_TAG)` + `cacheLife("hours")`), dengan `updateTag(ARTICLES_TAG)` dan `revalidatePath("/artikel")` / `/sitemap.xml` saat admin menerbitkan/menarik/mengubah artikel atau kategori; metadata Open Graph `article` + gambar sampul + JSON-LD `BreadcrumbList` dan `Article` (`articleLd`); query publik selalu menyaring `isPublished: true`, sehingga artikel berstatus draf memanggil `notFound()` (UI 404 + `meta robots noindex`) serta tidak muncul di `/artikel` maupun `/sitemap.xml`.
- Diverifikasi: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (33/33 lulus), `npm run build` lulus; uji browser di `http://localhost:3100` (menu & footer menuju `/artikel`, filter kategori `?kategori=...`, `?halaman=999999` aman tanpa 500, detail `/artikel/[slug]` memuat gambar sampul & inline WebP, string XSS aman tidak tereksekusi, metadata OG + `canonical` + JSON-LD `Article`/`BreadcrumbList`, `/sitemap.xml` hanya memuat artikel terbit, artikel draf & penarikan ke draf langsung merender 404 tanpa cache basi dan terbit ulang langsung tampil, serta tampilan mobile 390px tanpa horizontal overflow). Catatan PPR Next.js 16: karena `notFound()` dievaluasi di dalam `<Suspense>` saat streaming (`cacheComponents: true` + `partialPrefetching: true`, sama seperti `/layanan/[kategori]`), header awal wire tetap 200 sebelum batas `<Suspense>` mengganti isi ke UI 404 + `noindex`.
- Branch: `feat/t4.2-blog` bertumpuk di atas `feat/t4.1-cms-artikel`; lanjut ke `feat/t4.3-crud-properti`.


### 2026-12-14 · T4.1 · antigravity (Gemini 4 Hydrogen High)
- Selesai: CMS artikel & kategori artikel (`/admin/konten`, `/admin/konten/kategori`, `/admin/konten/artikel/baru`, `/admin/konten/artikel/[id]`), mengaktifkan menu `Konten` (`ready: true`), editor Tiptap v3 (`@tiptap/react` + `@tiptap/starter-kit` + `@tiptap/extension-image`) dengan unggah gambar sampul & gambar isi, serta pipeline gambar publik (ADR 0004).
- Keamanan & pipeline gambar (`src/lib/files.ts`, `src/server/services/public-file.service.ts`, `src/app/api/files/[id]/route.ts`, `next.config.ts`): hanya menerima JPG/PNG dari magic bytes (`detectRasterImageMime`, menolak SVG/PDF/HTML/DOCX), mengonversi ke WebP dan menghapus seluruh metadata EXIF via `sharp`, menyimpan `StoredFile` dengan `visibility: "PUBLIC"`, melayani gambar `PUBLIC` dengan `Cache-Control: public, max-age=31536000, immutable` & `X-Content-Type-Options: nosniff`, tanpa melonggarkan jalur `PRIVATE` (`Cache-Control: private, no-store`, tamu `401`, klien lain `404`).
- Keamanan konten & audit: `contentHtml` dirender di server dari `contentJson` Tiptap yang divalidasi (`src/lib/article-content.ts`) dan disaring ulang lewat allowlist `sanitize-html` (menolak `javascript:`/`data:`, node tak dikenal, dan melakukan escape teks mentah); setiap halaman, action, dan service memeriksa `requireRole(["ADMIN", "SUPER_ADMIN"])` + 2FA, memvalidasi ID (`isValidRecordId`), dan mencatat `file.upload_public`, `article.*`, serta `article_category.*` di `ActivityLog` beserta labelnya di `/admin/aktivitas`.
- Dependensi baru: `sharp`, `sanitize-html` (`@types/sanitize-html`), `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-link`, `@tiptap/extension-image`, `@tiptap/pm`.
- Diverifikasi: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (33/33 lulus, termasuk uji sanitasi XSS Tiptap, validasi skema artikel, dan filter magic bytes gambar publik), `npm run build` lulus; verifikasi node/sharp EXIF removal (`exifBeforePresent: true` → `exifAfterPresent: false`, WebP); uji browser di `http://localhost:3100` (tamu `401` dan klien lain `404` pada file `PRIVATE`, admin 2FA buat kategori & artikel dengan gambar sampul JPG + gambar inline PNG + penolakan `malicious.svg`, payload XSS `<script>alert("xss")</script>` tidak dieksekusi & ter-escape aman, terbitkan artikel, gambar `PUBLIC` WebP dapat diakses tanpa sesi dengan `Cache-Control: public`, `STAFF` & `CLIENT` ditolak dari `/admin/konten`, log aktivitas lengkap, serta tampilan 390px tanpa overflow horizontal).
- Branch: `feat/t4.1-cms-artikel` siap review; lanjut bertumpuk ke `feat/t4.2-blog`.


<!-- Entri terbaru di atas. Template:
### 2026-12-14 · Serah terima Tahap 4 (4.1–4.6) · claude-code → antigravity
Pemilik meminta seluruh Tahap 4 dikerjakan dalam satu perintah, **tetap berurutan**: 4.1 → 4.2 → 4.3 → 4.4 → 4.5 → 4.6.

**Aturan urutan:**
- Satu branch per task, bertumpuk: `feat/t4.1-cms-artikel` (sudah ada) → `feat/t4.2-blog` → `feat/t4.3-crud-properti` → `feat/t4.4-listing-properti` → `feat/t4.5-cms-konten` → `feat/t4.6-artikel-awal`.
- Lanjut ke task berikutnya hanya setelah pemeriksaan task ini lulus, diuji di browser, `docs/PROGRESS.md` dicentang dengan entri log, commit, dan push. Bila ada yang tidak bisa diluluskan, **berhenti** dan catat di log.
- Jangan berhenti untuk bertanya soal hal yang tidak menghalangi: pilih yang paling aman, catat di Pertanyaan Terbuka.
- Syarat keamanan dan "Selesai bila" pada entri T4.1 di bawah berlaku untuk semua task.

**4.2 Blog (PRD P-06):** `/artikel` (daftar, filter kategori, pagination) dan `/artikel/[slug]`. Hanya artikel terbit; draf = 404 untuk tamu. Metadata SEO, Open Graph, JSON-LD, masuk sitemap. Ikuti pola `catalog.ts` (`await connection()` + `"use cache"` + tag) karena build tidak punya database; terbit/tarik harus langsung memperbarui tag. Tautkan di menu dan footer.

**4.3 Properti admin (PRD A-06):** `/admin/properti` CRUD dan galeri (urutan, teks alt), memakai jalur gambar publik dari 4.1. `price` bertipe BigInt: ubah ke string sebelum dikirim ke client. Menu `ready: true`. Hapus dari publik lewat `isPublished`, bukan hapus permanen (ADR 0005).

**4.4 Listing publik (PRD P-07):** `/properti` dengan pencarian dan filter (lokasi, tipe, harga, jual/sewa) serta halaman detail dan galeri. Validasi parameter URL dengan zod dan batasi nomor halaman (`clampPage`). Jangan tampilkan `address` lengkap atau koordinat persis: tidak ada tanda persetujuan pemilik di skema, jadi tampilkan kota dan kecamatan saja.

**4.5 CMS testimoni, tim, FAQ (PRD A-05):** di bawah `/admin/konten`, hanya `ADMIN`/`SUPER_ADMIN`. Setelah menyimpan panggil `updateTag(CONTENT_TAG)`. FAQ berupa markdown: jangan render HTML mentah. **Jangan mengarang** testimoni, nama tim, atau foto.

**4.6 Artikel awal:** 5–10 artikel Bahasa Indonesia formal sesuai `docs/COPYWRITING.md`, lengkap dengan meta SEO, ditambahkan lewat seed **sebagai draf** (`isPublished: false`) untuk ditinjau pemilik. Seed tidak boleh menimpa artikel yang ada, dan dilewati bila belum ada Super Admin (penulis). Jangan mengarang nomor pasal, tarif, atau tenggat; tandai bagian yang perlu diverifikasi.

### 2026-12-14 · Serah terima T4.1 · claude-code → antigravity
**Model:** Gemini 4 Hydrogen High.

**Mulai:** `git fetch && git switch feat/t4.1-cms-artikel` (dibuat dari `main` yang sudah memuat Tahap 3).

**Lingkup (PRD A-05, bagian artikel saja):** admin membuat, mengubah, menerbitkan, dan menarik artikel: judul, slug, ringkasan, isi (rich text), kategori (`ArticleCategory`), gambar sampul dan gambar isi, judul & deskripsi SEO.
- Halaman publik `/artikel` adalah **4.2**, jangan dikerjakan di sini. FAQ, testimoni, tim adalah 4.5.
- Menu "Konten" sudah ada di `src/components/admin/nav-config.ts` (`/admin/konten`, masih `ready: false`); hanya `ADMIN` dan `SUPER_ADMIN`.
- Skema `Article` sudah ada: `contentJson` (dokumen Tiptap) dan `contentHtml` (HTML tersanitasi). Jangan ubah skema tanpa alasan yang ditulis di PR.
- Dependensi baru (Tiptap, sanitizer, pengolah gambar) boleh, sebutkan alasannya di PR.

**Keamanan, wajib:**
- `contentHtml` dibuat **di server** dari isi yang sudah divalidasi, lalu disanitasi dengan daftar izin. Jangan percaya HTML kiriman browser. Tolak tautan `javascript:`/`data:`. Uji dengan muatan XSS.
- Gambar publik (ADR 0004): `StoredFile` dengan `visibility: PUBLIC`, jenis ditentukan dari isi file (`src/lib/files.ts`), hanya JPG/PNG (tanpa SVG), dikonversi ke WebP, metadata EXIF dibuang.
- `/api/files/[id]` sekarang hanya melayani dokumen order dan mewajibkan sesi. Tambahkan jalur untuk file `PUBLIC` tanpa melonggarkan apa pun untuk file `PRIVATE`, lalu uji ulang: tamu tetap 401 dan klien lain tetap 404 pada dokumen order.
- `next.config.ts` memasang `Cache-Control: private, no-store` untuk semua `/api/files/*`. Aturan itu akan menimpa cache panjang gambar publik; sesuaikan tanpa membuat dokumen privat ikut di-cache.
- Setiap halaman, action, dan service memakai `requireRole` (termasuk 2FA). Argumen server action bisa dipalsukan: periksa tipe id (`assertId` di `order-core.ts` sebagai contoh). Catat aksi di `ActivityLog` dan tambahkan labelnya di `/admin/aktivitas`.

**Sudah tersedia, pakai ulang:** `getStorage()` (`src/server/storage`), `FileSizeInput` (`src/components/shared`, cegah galat file besar; batas body 11 MB), `clampPage` (`src/lib/pagination.ts`), `usePreservedActionState`, pola CRUD di `catalog-admin.service.ts` (termasuk `updateTag` setelah menyimpan).

**Jangan sentuh** (berlaku untuk seluruh Tahap 4) stack yang sedang berjalan (`/DATA/AppData/rumah-legal`, kontainer `rumah-legal-*`) dan database-nya.

**Selesai bila:** `npm run lint && npm run typecheck && npm run format:check && npm test && npm run build` lulus; uji browser: buat artikel bergambar, terbitkan, tarik, muatan XSS tidak jalan, `STAFF` dan klien ditolak, tampilan 390px; `docs/PROGRESS.md` diperbarui. Commit dengan trailer `Agent: antigravity`, push, **jangan merge**.

### 2026-12-14 · Audit T3.4–T3.9 · claude-code (Sonnet)
- Branch `fix/t3.9-audit-tahap3` (di atas `feat/t3.9-audit-akses`). Ditinjau: kode 3.3–3.9. Hak akses order, dokumen, dan catatan internal: tidak ditemukan kebocoran.
- Diperbaiki (terbukti di browser pada build asli): unggahan di atas 11 MB membuat halaman galat; pesan sukses hilang setelah status menjadi Perlu Perbaikan/Selesai; draf yang dibatalkan tampil sebagai "pengajuan berhasil" dan muncul di cek status publik; nomor halaman raksasa membuat halaman admin galat.
- Diperbaiki (dari pembacaan kode): batas 10 draf bisa dilewati lewat permintaan bersamaan; id dari server action tidak diperiksa tipenya; baris baru (CRLF) dihitung dua karakter; log galat SMTP memuat alamat email penerima.
- Diverifikasi: lint, typecheck, format, build, 25 unit test; uji browser alur order dari daftar sampai unduh hasil (admin, staf, direksi, dua klien, tamu) dan uji integrasi batas draf.
- Tidak diubah: `npm audit` 3 temuan high dari Prisma CLI (perbaikan otomatisnya turun ke Prisma 6).
- Keputusan pemilik: kode order kini `RLI-YYMM-XXXXXXXX` (8 karakter acak), menggantikan nomor urut yang bisa ditebak di `/cek-status` (ADR 0005 diubah). Kode lama berformat angka tidak diterima lagi di cek status; data uji lama perlu dibuat ulang.

### YYYY-MM-DD · T<x.y> · <agent> (<model>)
- Selesai:
- Belum:
- File disentuh:
- Keputusan:
- Masalah diketahui:
-->

### 2026-12-14 · T3.9 · antigravity (Gemini 4 Hydrogen High)
- Selesai: audit keamanan & akses data klien Tahap 3 secara menyeluruh, disertai 3 penguatan:
  1. **Header `Cache-Control: private, no-store` (`next.config.ts`)**: diterapkan pada `/api/files/:path*`, `/akun/:path*`, dan `/admin/:path*` agar respons berdata klien/dokumen/catatan internal tidak tersimpan di cache proxy atau browser.
  2. **Pelestarian rute tujuan di detail order klien (`src/app/(client)/akun/order/[kode]/page.tsx`)**: memanggil `requireUser("/akun/order/<kode>")` agar tautan email langsung mengarahkan klien kembali ke order bersangkutan setelah login.
  3. **Halaman Log Aktivitas Sistem (`/admin/aktivitas`, PRD A-08)**: `listActivityLogs()` di `src/server/services/audit.ts` dijaga `requireRole(["SUPER_ADMIN", "ADMIN", "DIRECTOR"])` dengan filter entitas, pencarian, paginasi (30/halaman), kartu mobile + tabel desktop, serta label aksi Bahasa Indonesia tanpa menampilkan data pribadi (`ActivityLog` bebas `formData`, nama file, isi catatan internal, dan PII klien). Menu `"Log Aktivitas"` diaktifkan untuk `ADMIN`, `DIRECTOR`, dan `SUPER_ADMIN` di `nav-config.ts`.
- File disentuh: `next.config.ts`, `src/app/(client)/akun/order/[kode]/page.tsx`, `src/server/services/audit.ts`, `src/app/(admin)/admin/aktivitas/page.tsx`, `src/components/admin/nav-config.ts`, `docs/PROGRESS.md`.
- Diverifikasi: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (24/24 lulus), `npm run build` (41 rute), dan `npm run build:seed` semuanya lulus tanpa `.env`. Uji HTTP (`curl`) & browser (`prisma dev` + `next start`): tamu ke `/api/files/x` (`401`), `/akun/order/RLI-2612-0001` & `/admin/aktivitas` redirect dengan `Cache-Control: private, no-store`; `DIRECTOR` melihat mode lihat pada `/admin/order/[id]` tanpa form mutasi, tidak bisa membuka portal `/akun/order/*`, melihat `/admin/aktivitas?entitas=Order` bebas PII pada desktop maupun `390x844` mobile; `CLIENT` ditolak dari `/admin/order` & `/admin/aktivitas`; nol error konsol.
- Status Rilis 2: seluruh task Tahap 3 (`3.1`–`3.9`) selesai dan terverifikasi pada rangkaian branch bertumpuk `fix/t2.6-pendaftaran-akun` → … → `feat/t3.9-audit-akses` (siap di-review & di-merge berurutan ke `main`).

### 2026-12-14 · T3.7 · antigravity (Gemini 4 Hydrogen High)
- Selesai: halaman publik `/cek-status` (pencarian status order via kode `RLI-YYMM-NNNN`), penambahan tautan `"Cek Status Order"` di footer (`site-footer.tsx`), serta penambahan `/cek-status` di `sitemap.ts`. Pencarian memakai server action (`checkPublicOrderStatusAction`) dengan validasi zod (`orderStatusLookupSchema`) dan `usePreservedActionState` agar kode tetap tertahan di input.
- Keamanan & privasi (UU PDP): rate limit per-IP (20/15 menit), order berstatus `DRAFT` dianggap tidak ada, dan hasil publik hanya menampilkan kode, nama paket, status terkini, waktu pengajuan/pembaruan WITA, serta tahapan status (`toStatus` + waktu) tanpa nama/email/telepon klien, data formulir, catatan tim (`OrderNote`/`statusHistory.note`), atau tautan berkas; rincian lengkap diarahkan ke `/masuk?next=/akun/order/[kode]`.
- File disentuh: `src/lib/validation/order-status-lookup.ts`, `src/lib/validation/order-status-lookup.test.ts`, `src/server/services/public-status.service.ts`, `src/app/(public)/cek-status/actions.ts`, `src/app/(public)/cek-status/page.tsx`, `src/components/public/status-lookup-form.tsx`, `src/components/public/site-footer.tsx`, `src/app/sitemap.ts`, `docs/PROGRESS.md`.
- Diverifikasi: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (24/24 lulus), dan `npm run build` (40 rute) lulus. Cek `/sitemap.xml` berisi `/cek-status`; uji browser lokal (`prisma dev` + `next start`): tautan footer ke `/cek-status`, tolak kode invalid `"BAD-123"`, tolak kode tidak ditemukan `"RLI-9999-9999"`, pencarian `"rli-2612-0001"` (`Selesai`) & `"RLI-2612-0004"` (`Perlu Perbaikan`) menampilkan milestone tanpa PII/catatan internal/catatan revisi/tautan `/api/files/`, tautan portal klien ke `/masuk?next=%2Fakun%2Forder%2F...`, tampilan mobile `390x844` tanpa overflow horizontal, serta 0 error konsol.

### 2026-12-14 · T3.6 · antigravity (Gemini 4 Hydrogen High)
- Selesai: pengiriman notifikasi email otomatis pada perubahan status order (`src/server/services/order-notify.ts`) yang dipanggil oleh `orderService.transition()` (`src/server/services/order.service.ts`) tepat setelah transaksi database berhasil berkomit. Menggunakan template T3.8 (`buildOrderStatusNotification` untuk email klien berisi status terbaru, catatan publik opsional/revisi, dan tautan `/akun/order/[kode]`, serta `buildAdminOrderSubmittedNotification` ke `LEAD_NOTIFY_EMAIL` saat order baru berstatus `SUBMITTED` tanpa PII). Kegagalan SMTP/lookup tidak pernah membatalkan perubahan status yang sudah tersimpan.
- File disentuh: `src/server/services/order-notify.ts`, `src/server/services/order.service.ts`, `docs/PROGRESS.md`.
- Diverifikasi: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (22/22 lulus), dan `npm run build` lulus. Uji langsung di browser + Mailpit (`127.0.0.1:8025`): transisi `RLI-2612-0004` oleh admin dari `Diajukan → Verifikasi` dan `Verifikasi → Perlu Perbaikan` (dengan catatan `"Mohon unggah ulang KTP pendiri yang jelas."`) mengirimkan kedua email (HTML + teks polos) ke `klien1@rumahlegal.test` dengan tautan `/akun/order/RLI-2612-0004` yang benar; nol error konsol.

### 2026-12-14 · T3.8 · antigravity (Gemini 4 Hydrogen High)
- Selesai: template email dan teks notifikasi Bahasa Indonesia formal untuk seluruh status order di `src/lib/order-notifications.ts` (`buildOrderStatusNotification` menghasilkan subjek, teks polos, HTML responsif berpalet navy/emas dengan escape HTML ketat, serta `shortText` untuk saluran pesan singkat; ditambah `buildAdminOrderSubmittedNotification` bebas PII) serta dukungan `html?: string` pada `MailMessage` di `src/server/email/mailer.ts`.
- File disentuh: `src/lib/order-notifications.ts`, `src/lib/order-notifications.test.ts`, `src/server/email/mailer.ts`, `docs/PROGRESS.md`.
- Diverifikasi: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (22/22 lulus, termasuk 3 uji baru untuk semua 8 status, proteksi XSS/HTML escaping, dan notifikasi admin bebas PII), serta `npm run build` lulus.

### 2026-12-14 · T3.5 · antigravity (Gemini 4 Hydrogen High)
- Selesai: manajemen order admin (`/admin/order`, `/admin/order/[id]`) + aktivasi menu `Order` (`ready: true`) di `src/components/admin/nav-config.ts`. Mendukung daftar order dengan tab status + jumlah, pencarian kode/klien/layanan, filter penanggung jawab, paginasi (20/halaman), kartu mobile + tabel desktop, penugasan staf (`ADMIN`/`SUPER_ADMIN`), transisi status berbasis `availableTransitions(actor, order)` via `orderService.transition()`, unggah/arsip dokumen hasil (`documentService`, `kind: "RESULT"` khusus saat `IN_PROGRESS`), catatan internal tim (`OrderNote`), ringkasan formulir & unduh berkas persyaratan klien, serta riwayat status.
- Keamanan & integritas: semua halaman, server action, dan service di `order-admin.service.ts` memanggil `requireRole()` dan `orderScope(actor)` (`STAFF` hanya mengakses order yang ditugaskan padanya; `DIRECTOR` mode lihat tanpa mutasi; penugasan dibatasi `ADMIN`/`SUPER_ADMIN` dengan kunci baris `FOR UPDATE`); catatan internal `OrderNote` ditandai jelas tidak tampil ke klien dan tidak dicatat ke `ActivityLog`; form penugasan & status memakai `usePreservedActionState` agar `<select>` tidak ter-reset.
- File disentuh: `src/lib/validation/order.ts`, `src/server/services/order-admin.service.ts`, `src/app/(admin)/admin/order/actions.ts`, `src/app/(admin)/admin/order/page.tsx`, `src/app/(admin)/admin/order/[id]/page.tsx`, `src/components/admin/orders/order-admin-forms.tsx`, `src/components/admin/nav-config.ts`, `docs/PROGRESS.md`.
- Diverifikasi: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (19/19 lulus), dan `npm run build` (39 rute) lulus. Uji browser lokal (`prisma dev` + `next start`): `SUPER_ADMIN` cek daftar `/admin/order`, tugaskan `RLI-2612-0002` ke `Staf Satu` (retensi `<select>`), tambah catatan internal `"Catatan internal T3.5"`, ubah status `Verifikasi → Diproses`, penolakan selesai tanpa file hasil (`"Unggah dokumen hasil sebelum menyelesaikan order."`), unggah `hasil-cv.pdf`, ubah ke `Selesai` dengan catatan publik; tampilan mobile `390x844` tanpa overflow horizontal; `STAFF` hanya melihat order yang ditugaskan (`RLI-2612-0002`) dan ditolak (`"Order tidak ditemukan"`) pada order tidak ditugaskan (`RLI-2612-0004`); `klien1` melihat `hasil-cv.pdf` dan catatan publik tanpa melihat catatan internal; nol error konsol.

### 2026-12-14 · T3.4 · antigravity (Gemini 4 Hydrogen High)
- Selesai: dashboard portal klien (`/akun` ringkasan status & 5 order terbaru, header navigasi akun di `akun/layout.tsx`, daftar order `/akun/order` dengan filter status & pencarian kode/layanan, serta detail order `/akun/order/[kode]`). Detail menampilkan riwayat progres (`OrderStatusHistory`), ringkasan formulir, unduh berkas persyaratan, unduh dokumen hasil (`COMPLETED` saja, lewat `/api/files/[id]`), alur perbaikan inline saat `NEEDS_REVISION` (edit formulir + unggah syarat + `"Kirim Perbaikan ke Verifikasi"` lewat `orderService.transition({ to: "VERIFYING" })`), dan pembatalan dua langkah saat `DRAFT`/`SUBMITTED`.
- Keamanan & integritas: seluruh query di `client-order.service.ts` memakai `requireOrderActor()` + `orderScope(actor)` dan membatasi peran `CLIENT`; `OrderNote` (catatan internal staf) tidak pernah dipilih atau ditampilkan ke klien; dokumen `RESULT` disembunyikan sebelum status `COMPLETED`; badge status diseragamkan di `src/lib/labels.ts` (`orderStatusBadgeClasses`).
- File disentuh: `src/lib/labels.ts`, `src/server/services/client-order.service.ts`, `src/app/(client)/akun/layout.tsx`, `src/app/(client)/akun/page.tsx`, `src/app/(client)/akun/order/page.tsx`, `src/app/(client)/akun/order/[kode]/page.tsx`, `src/app/(client)/akun/order/actions.ts`, `src/app/(client)/akun/order/baru/actions.ts`, `src/app/(client)/akun/order/baru/page.tsx`, `src/components/client/order/dynamic-order-form.tsx`, `src/components/client/order/requirement-uploader.tsx`, `src/components/client/order/order-detail-actions.tsx`, `docs/PROGRESS.md`.
- Diverifikasi: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (19/19 lulus), dan `npm run build` (37 rute) lulus. Uji browser lokal (`prisma dev` + `next start`): ringkasan & filter `/akun/order`; `RLI-2612-0001` (`COMPLETED`) timeline + catatan publik + unduh PDF hasil (`200`, `attachment`), catatan internal tidak muncul; `RLI-2612-0002` (`NEEDS_REVISION`) edit formulir + unggah `dokumen-revisi.pdf` + kirim perbaikan → `Verifikasi`; `RLI-2612-0003` (`SUBMITTED`) tampilan `390x844` tanpa overflow horizontal + pembatalan → `Dibatalkan`; `klien2` tidak dapat membuka order maupun `/api/files/[id]` milik `klien1` (`404`); nol error konsol.

### 2026-12-14 · T3.3 · antigravity (Gemini 4 Hydrogen High)
- Selesai: alur pengajuan order klien end-to-end (`pilih paket → isi formulir → unggah dokumen → ringkasan & ajukan`) + tombol `"Ajukan Order"` pada `/layanan/[kategori]/[paket]` (`prefetch={false}` serta `src/proxy.ts` mempertahankan parameter `?paket=...` saat tamu dialihkan ke `/masuk?next=...`, dan membuang `_rsc`). Halaman `/akun/order/baru` mendukung pemilihan paket, daftar draf tersimpan untuk dilanjutkan nanti, konfirmasi paket dari `?paket=...`, formulir dinamis dari `ServicePackage.formSchema` (`text`, `textarea`, `number`, `select`, `date`) dengan `usePreservedActionState` agar `<select>` tidak ter-reset saat simpan draf, unggah & arsip dokumen per `PackageRequirement` via `documentService` + tautan unduh `/api/files/[id]`, dan pengajuan final lewat `orderService.transition({ to: "SUBMITTED" })`. Tautan `"Ajukan Order Baru"` ditambahkan di `/akun`.
- Keamanan & integritas: definisi `FormFieldDef` + parser & builder zod dinamis dipusatkan di `src/lib/validation/order-form.ts` (diimpor oleh `prisma/seed/data.ts`, membuang field di luar skema); `order-form.service.ts` memakai `requireOrderActor()`, `orderScope(actor)`, batasan khusus `CLIENT`, rate limit + batas 10 draf aktif per klien pada pembuatan draf, kunci baris `Order` (`SELECT ... FOR UPDATE`) saat menyimpan `Order.formData` (status `DRAFT`/`NEEDS_REVISION`), serta validasi kelengkapan formulir dan dokumen sebelum `SUBMITTED`. Data formulir tidak dicatat ke `ActivityLog` (`order.update_form` hanya `entityId`), log konsol, maupun URL.
- File disentuh: `src/lib/validation/order-form.ts`, `src/lib/validation/order-form.test.ts`, `prisma/seed/data.ts`, `src/server/services/order-form.service.ts`, `src/app/(client)/akun/order/baru/actions.ts`, `src/app/(client)/akun/order/baru/page.tsx`, `src/app/(client)/akun/page.tsx`, `src/app/(client)/akun/layout.tsx`, `src/app/(public)/layanan/[kategori]/[paket]/page.tsx`, `src/components/client/order/{order-stepper,dynamic-order-form,requirement-uploader,order-summary}.tsx`, `src/components/admin/use-preserved-action.ts`, `src/proxy.ts`, `docs/PROGRESS.md`.
- Untuk 3.4: daftar order aktif dan timeline ada di `/akun/order` & `/akun/order/[kode]`; order `DRAFT` bisa ditautkan ke `/akun/order/baru?draf=<orderId>`, sedangkan perbaikan `NEEDS_REVISION` dapat memakai ulang `saveOrderForm`, `DynamicOrderForm`, dan `RequirementUploaderList`.
- Diverifikasi: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (19 uji lulus, termasuk 7 uji baru `order-form.test.ts`), `npm run build`, dan `npm run build:seed` lulus. Uji browser lokal (`prisma dev` PostgreSQL + Mailpit + `next start`): tamu klik `"Ajukan Order"` di `/layanan/legal-perizinan/pendirian-pt` → `/masuk?next=%2Fakun%2Forder%2Fbaru%3Fpaket%3Dpendirian-pt`; daftar klien (`klien1` via Mailpit) → buat draf `RLI-2612-0001` → validasi wajib form → simpan draf → muat ulang dari daftar draf tersimpan; uji `<select>` pada draf `pengecekan-legalitas-properti` (`RLI-2612-0002`); unggah file palsu ditolak; unggah PDF ~9,5 MB (`ktp-besar.pdf`, `9,5 MB`) via server action berhasil + unduh `/api/files/[id]` HTTP 200; ajukan order saat `Bukti alamat usaha` kosong ditolak (`"Dokumen wajib belum lengkap: Bukti alamat usaha."`); hapus & unggah ulang `bukti-domisili.pdf`; `klien2` gagal membuka draf `klien1` (`"Draf Order Tidak Ditemukan"`); viewport `390x844` tanpa overflow horizontal; ajukan final → status `Diajukan` (`terkirim=1`), nol error konsol, dan `ActivityLog` bebas data formulir/nama file.

### 2026-12-14 · Serah terima T3.3 · claude-code → antigravity
**Model:** Gemini 4 Hydrogen High.

**Mulai dari sini (bukan dari `main`, karena 3.1 dan 3.2 belum di-merge):**
`git fetch && git switch -c feat/t3.3-form-order origin/feat/t3.2-upload-dokumen`

**Lingkup (PRD C-02): pilih paket → isi formulir → unggah dokumen → ajukan.**
- Tombol "Ajukan order" di `/layanan/[kategori]/[paket]` (tamu → `/masuk?next=...`; tombol konsultasi tetap ada).
- `/akun/order/baru` atau sejenisnya: buat draf, formulir dinamis dari `ServicePackage.formSchema` (bentuk `FormFieldDef` di `prisma/seed/data.ts`: text, textarea, number, select, date), unggah per syarat dokumen, ringkasan, lalu ajukan.
- Draf bisa dilanjutkan nanti. Daftar order dan timeline lengkap adalah 3.4, jangan dikerjakan di sini.
- Skema zod formulir di `src/lib/validation/order-form.ts`, dibangun dari `formSchema`; simpan ke `Order.formData` lewat service baru, hanya saat status DRAFT atau NEEDS_REVISION dan hanya oleh pemiliknya (kunci baris order seperti di `document-core.ts`).

**Sudah tersedia, pakai dan jangan buat tandingannya:**
- `orderService.createDraft(packageId)` dan `orderService.transition({ orderId, to: "SUBMITTED" })`.
- `documentService.upload/archive`; unduh lewat `/api/files/<fileId>`.
- `orderScope(actor)` wajib di setiap query order; `OrderError.message` sudah berbahasa Indonesia.
- Hanya peran `CLIENT` yang bisa membuat order.

**Aturan:**
- Server action → zod → service. `requireOrderActor()` atau `requireUser` di setiap halaman dan action.
- Status hanya lewat `orderService.transition()`.
- Jangan ubah `schema.prisma`, `src/server/auth`, aturan transisi, atau aturan dokumen. Bila terasa perlu, catat di Pertanyaan Terbuka.
- Batasi jumlah draf per klien atau pakai `rateLimit` pada pembuatan draf.
- Data formulir bisa berisi data pribadi: jangan masuk log, ActivityLog, atau URL.
- Jangan membuka endpoint `/api/auth` tambahan.

**Selesai bila:** lint, typecheck, format:check, `npm test`, build lulus; diuji di browser sampai order berstatus Diajukan, termasuk unggah file mendekati 10 MB lewat formulir (belum pernah diuji), dokumen wajib kurang ditolak, klien lain tidak bisa membuka draf, dan tampilan 390px. Perbarui PROGRESS, push, jangan merge. Trailer `Agent: antigravity`, `Model: <model>`.

### 2026-12-14 · T3.2 · claude-code (Sonnet)
- Selesai: `StorageDriver` lokal (`src/server/storage`), pemeriksaan file dari isi (`src/lib/files.ts`: PDF/JPG/PNG/DOCX tanpa makro, maks. 10 MB), `documentService.upload/archive`, unduhan `GET /api/files/[id]` (cek sesi + hak akses, selalu `attachment`), batas body 11 MB di `next.config.ts`. Belum ada halaman unggah (3.3–3.5).
- Aturan: klien mengubah persyaratan hanya saat DRAFT/NEEDS_REVISION; staf yang ditugaskan/admin mengunggah hasil hanya saat IN_PROGRESS; dokumen tidak dihapus, hanya diarsipkan; unggah, arsip, dan unduh dicatat di ActivityLog tanpa nama file.
- Untuk 3.3–3.5: panggil `documentService` dari server action (`file.arrayBuffer()` → `Uint8Array`); tautan unduh `/api/files/<fileId>`; tangkap `OrderError` untuk pesan.
- Belum: file publik (properti/artikel, konversi WebP) menyusul di Tahap 4; bukti bayar di 5.2; tidak ada pemindaian virus dan metadata EXIF foto tidak dibuang.
- Diverifikasi: lint, typecheck, format:check, build, `npm test` (12 uji) lulus; uji integrasi sementara dengan PostgreSQL + aplikasi hasil build (hak akses service dan HTTP). Unggah lewat server action belum diuji karena belum ada formulirnya.
- Branch `feat/t3.2-upload-dokumen` bertumpuk di atas `feat/t3.1-status-order`.

### 2026-12-14 · T3.1 · claude-code (Sonnet)
- Selesai: aturan transisi murni (`src/lib/order-status.ts`), kode order `RLI-YYMM-NNNN` (`src/lib/order-code.ts`), label status, skema zod, dan `orderService` (`createDraft`, `transition`, `orderScope`). Belum ada halaman atau server action.
- Cara pakai (3.2–3.7): ubah status HANYA lewat `orderService.transition()`; semua query order/dokumen memakai `orderScope(actor)`; `order-core.ts` hanya untuk service dan uji, jangan dipanggil dari UI.
- Untuk 3.2: unggah/arsip dokumen harus mengunci baris `Order` (`SELECT ... FOR UPDATE`) dan memeriksa status, agar tidak balapan dengan pengajuan.
- Untuk 3.6: notifikasi email dipasang di `orderService.transition` setelah transaksi (hasilnya berisi `from`, `to`, `code`).
- Catatan: syarat dokumen dibaca langsung dari paket, jadi syarat wajib yang ditambahkan admin setelah order diajukan ikut diperiksa saat klien mengirim perbaikan.
- Diverifikasi: lint, typecheck, format:check, build, `npm test` (7 uji, baru) lulus; uji integrasi sementara dengan PostgreSQL (hak akses, dokumen wajib, penomoran bersamaan, perubahan bersamaan).
- Branch `feat/t3.1-status-order` bertumpuk di atas `fix/t2.6-pendaftaran-akun`; merge perbaikan itu lebih dulu.

### 2026-12-14 · T2.6 (perbaikan) · claude-code (Sonnet)
- Temuan tinjauan ulang (terbukti lewat uji): pendaftaran ulang menghapus akun belum terverifikasi, sehingga pihak lain bisa mengganti sandi akun yang sedang menunggu verifikasi (bila korban lalu mengeklik tautan terbaru, sandi penyerang yang aktif) dan menghidupkan lagi akun belum terverifikasi yang dinonaktifkan. Endpoint `/api/auth/*` juga melewati validasi, persetujuan, dan ActivityLog aplikasi.
- Selesai: pendaftaran hanya meminta nama, email, dan persetujuan; sandi disetel lewat tautan di email (sekaligus verifikasi). Akun yang sudah ada tidak diubah. `disableSignUp: true`. Lewat HTTP hanya `GET /api/auth/reset-password/:token` yang dibuka. Menggantikan butir 3 pada entri T2.6 di bawah.
- File disentuh: `src/app/(auth)/{actions.ts,daftar/page.tsx,masuk/page.tsx}`, `src/app/api/auth/[...all]/route.ts`, `src/components/auth/forms.tsx`, `src/lib/validation/auth.ts`, `src/server/auth/index.ts`, `docs/adr/0003-autentikasi.md`, `docs/DEPLOY.md`.
- Diverifikasi: lint, typecheck, format:check, build lulus (salinan bersih); uji browser + Mailpit: alur Super Admin/2FA, pendaftaran klien, skenario pengambilalihan, akun nonaktif, endpoint tertutup, rate limit.
- Catatan: rencana QA 2.6/6.3 masih perlu tinjauan penuh. Akun uji lama yang belum terverifikasi tetapi sudah bersandi (hanya ada bila database pernah dipakai dengan versi sebelumnya) sebaiknya dihapus sebelum produksi.

### 2026-12-14 · Audit Tahap 0–2 & Perbaikan UI · antigravity (Gemini 4 Hydrogen High)
- Selesai: audit menyeluruh Tahap 0–2 di atas database bersih (`prisma dev`, `prisma migrate deploy`, seed idempoten 2x + `dist/seed.mjs`) dan server produksi lokal + Mailpit, disertai perbaikan 2 temuan bug navigasi/form:
  1. **Tautan `Lanjutkan` setelah aktivasi 2FA (`two-factor-setup.tsx`)**: diganti ke navigasi dokumen penuh (`<a href={destination}>`) agar browser langsung memuat `/admin` atau `/akun` dengan cookie sesi 2FA terbaru, bukan memutar ulang pengalihan cache RSC lama ke `/akun/keamanan?wajib=1`.
  2. **Reset `<select>` oleh `form.reset()` React 19 pada form ubah admin (`use-preserved-action.ts`, `lead-forms.tsx`, `package-form.tsx`, `category-form.tsx`, `user-forms.tsx`)**: form edit memakai `usePreservedActionState` (`onSubmit` + `startTransition`) serta state terkontrol untuk `<select>` agar nilai pilihan tidak kembali ke opsi pertama setelah aksi server selesai.
- File disentuh: `src/components/auth/two-factor-setup.tsx`, `src/components/admin/use-preserved-action.ts`, `src/components/admin/leads/lead-forms.tsx`, `src/components/admin/services/package-form.tsx`, `src/components/admin/services/category-form.tsx`, `src/components/admin/users/user-forms.tsx`, `docs/PROGRESS.md`.
- Diverifikasi:
  - Cek CI statis: bebas kebocoran rahasia/PDF, `prisma migrate diff --exit-code` (`0`), `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run build`, dan `npm run build:seed` semuanya lulus.
  - Cek HTTP & SEO: `/api/health` (`200`, `database: ok`), `/robots.txt` (`200`), `/sitemap.xml` (`27` URL), `/opengraph-image` (`200`, `image/png`), `/icon.svg` (`200`), `/tidak-ada` (`404`), header keamanan & CSP pada `/` + `Cache-Control: no-store` pada `/api/auth/get-session`, serta `/admin` tamu dialihkan ke `/masuk?next=%2Fadmin`.
  - Uji browser E2E (`http://localhost:3000` + Mailpit): semua rute publik Tahap 1 + kirim lead `/kontak` + notifikasi `lead-notify@rumahlegal.test`; onboarding `SUPER_ADMIN` (`/lupa-sandi` → `/setel-sandi` → `/masuk` → `/akun/keamanan?wajib=1` → 2FA); ubah harga paket & kelola syarat di `/admin/layanan` langsung tercermin di katalog publik; undang staf baru (`STAFF`) di `/admin/pengguna` → aktivasi 2FA → klik `"Lanjutkan"` langsung masuk `/admin`; ketahanan `<select>` saat simpan berulang di `/admin/lead`, `/admin/layanan`, dan `/admin/pengguna`; pendaftaran `CLIENT` (`/daftar` → verifikasi email → `/masuk` → `/akun`, terblokir dari `/admin`); nol error konsol & nol pelanggaran CSP; entri `ActivityLog` lengkap tanpa PII.
- Catatan: kolom catatan tindak lanjut teks bebas pada model `Lead` belum termasuk di `prisma/schema.prisma` saat ini (perubahan tindak lanjut memakai `status`, `assigneeId`, dan riwayat `ActivityLog`).

### 2026-12-14 · T1.8 (lanjutan polish & audit keyboard) · antigravity (Gemini 4 Hydrogen High)
- Selesai: menuntaskan audit visual, aksesibilitas keyboard, pembaca layar, dan kontras seluruh halaman publik (`/` hingga `/syarat-ketentuan` + 404). Perbaikan: menutup laci menu mobile saat logo diklik (`mobile-nav.tsx`), menandai label tooltip tombol WhatsApp sebagai `aria-hidden` agar tidak dibaca ganda dan memunculkannya saat `focus-visible` (`whatsapp-button.tsx`), menormalkan link `tel:` serta memperbesar area ketuk tautan hukum di footer (`site-footer.tsx`), dan menambahkan `tabIndex={-1}` pada `<main id="konten">` untuk skip link (`(public)/layout.tsx`).
- File disentuh: `src/app/(public)/layout.tsx`, `src/components/public/mobile-nav.tsx`, `src/components/public/whatsapp-button.tsx`, `src/components/public/site-footer.tsx`, `docs/PROGRESS.md`.
- Diverifikasi: `npm run lint`, `npm run typecheck`, `npm run format:check`, dan `npm run build` lulus (Node 24); cek kontras token `theme.css` (semua pasangan teks ≥ 4,83:1); uji browser lokal seluruh 10 rute publik pada desktop `1280x800` & mobile `390x844` (tepat 1 `h1`/halaman, landmark lengkap, nol overflow horizontal, nol error konsol), navigasi keyboard skip-link + header + akordeon FAQ + `Escape`/logo di drawer mobile, serta validasi `aria-invalid`/`role="alert"` pada `/kontak`.

### 2026-12-14 · T2.6 · antigravity (Gemini 4 Hydrogen High)
- Selesai: review keamanan & penguatan auth/admin (menutup 3 catatan T2.1 + temuan header keamanan di ARCHITECTURE.md §6):
  1. **Header keamanan & CSP (`next.config.ts`)**: `Content-Security-Policy` (tanpa `'unsafe-eval'` di produksi, `frame-src 'self' https://www.google.com` untuk peta `/kontak`, `img-src 'self' blob: data:` untuk QR 2FA, `frame-ancestors 'none'`, `upgrade-insecure-requests` aktif saat URL HTTPS), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy`, serta `Cache-Control: no-store` pada `/api/auth/:path*`.
  2. **Audit `ActivityLog` kejadian auth (`src/server/services/audit.ts`, `auth/index.ts`, `(auth)/actions.ts`, `(client)/akun/actions.ts`)**: mencatat `auth.signup`, `auth.email_verified`, `auth.signin_success`, `auth.signin_2fa_challenge`, `auth.signin_failed`, `auth.2fa_success`, `auth.2fa_failed`, `auth.2fa_enabled`, `auth.2fa_setup_failed`, `auth.password_reset_requested`, `auth.password_reset`, dan `auth.signout` tanpa menyimpan sandi, token, atau tebakan email.
  3. **Mitigasi pre-registration squatting**: di `signUpAction`, akun `CLIENT` belum terverifikasi yang belum memiliki data bisnis (`ordersAsClient`, `leadsAssigned`, `orderNotes`, `statusChanges`, `uploadedFiles`, maupun log selain `auth.signup`) dibersihkan sebelum `signUpEmail` sehingga pemilik asli dapat merebut kembali emailnya dengan sandi sendiri; teks email verifikasi juga diperjelas agar penerima tidak mengeklik tautan bila tidak merasa mendaftar.
  4. **Konsistensi penjaga server (`dashboard.service.ts`)**: `getDashboard()` memanggil `requireRole()` langsung di layer service seperti T2.3–T2.5.
  5. **Asumsi IP rate limit (`docs/DEPLOY.md`)**: mendokumentasikan keharusan trafik publik masuk lewat `cloudflared` (port `app` tidak dibuka ke publik) agar `cf-connecting-ip` tidak dapat dipalsukan.
- File disentuh: `next.config.ts`, `src/server/services/audit.ts`, `src/server/auth/index.ts`, `src/app/(auth)/actions.ts`, `src/app/(client)/akun/actions.ts`, `src/server/services/dashboard.service.ts`, `src/app/(admin)/admin/page.tsx`, `docs/DEPLOY.md`, `docs/PROGRESS.md`.
- Diverifikasi: `npm run lint`, `npm run typecheck`, `npm run format:check`, dan `npm run build` lulus (Node 24). Cek header HTTP via `curl` pada `/` & `/api/auth/get-session`; uji browser lokal (`prisma dev` + Mailpit + `next start`): nol error CSP di `/`, `/kontak`, `/admin` (dengan 2FA `SUPER_ADMIN`); uji pre-registration squatting (`squat2@rumahlegal.test` daftar ulang → tautan terbaru memverifikasi sandi pemilik asli `VictimPassword123!` dan menolak `AttackerPassword123`); verifikasi `ActivityLog` mencatat seluruh kejadian auth.

### 2026-12-14 · T2.5 · antigravity (Gemini 4 Hydrogen High)
- Selesai: manajemen pengguna & peran staf (`/admin/pengguna`, `/admin/pengguna/baru`, `/admin/pengguna/[id]`) + aktivasi menu `Pengguna` (`ready: true`) di `src/components/admin/nav-config.ts`. Mendukung daftar pengguna dengan tab peran + jumlah, pencarian nama/email/telepon, filter status aktif/nonaktif, paginasi (20/halaman), tampilan kartu mobile + tabel desktop, tambah/undang staf (mengirim tautan setel sandi Better Auth `/setel-sandi`), ubah profil/peran/status aktif, kirim ulang tautan setel sandi, cabut semua sesi aktif, dan riwayat perubahan akun.
- Keamanan & integritas: semua halaman, server action, dan fungsi service di `user-admin.service.ts` memanggil `requireRole(["SUPER_ADMIN"], "/admin/pengguna")` sendiri. Perlindungan di DB (`SELECT ... FOR UPDATE`): melarang `SUPER_ADMIN` menurunkan peran atau menonaktifkan dirinya sendiri maupun `SUPER_ADMIN` aktif terakhir; mencabut seluruh `Session` aktif pengguna secara otomatis saat peran berubah atau akun dinonaktifkan; mencatat `ActivityLog` (`user.create`, `user.change_role`, `user.activate`, `user.deactivate`, `user.update`, `user.send_password_reset`, `user.revoke_sessions`) tanpa PII.
- File disentuh: `src/lib/admin-labels.ts`, `src/lib/validation/user.ts`, `src/server/services/user-admin.service.ts`, `src/app/(admin)/admin/pengguna/actions.ts`, `src/app/(admin)/admin/pengguna/page.tsx`, `src/app/(admin)/admin/pengguna/baru/page.tsx`, `src/app/(admin)/admin/pengguna/[id]/page.tsx`, `src/components/admin/users/user-forms.tsx`, `src/components/admin/nav-config.ts`, `docs/PROGRESS.md`.
- Diverifikasi: `npm run lint`, `npm run typecheck`, `npm run format:check`, dan `npm run build` lulus (Node 24). Uji browser lokal (`prisma dev` PostgreSQL + Mailpit + `next start`): `SUPER_ADMIN` (`superadmin@rumahlegal.test` + 2FA) cek tab peran & cari, mobile `390x844` tanpa overflow, tambah staf baru (`stafbaru@rumahlegal.test`) + cek email setel sandi masuk di Mailpit, ubah peran (`Staf` → `Admin`) lalu langsung nonaktifkan tanpa reload (peran tetap `Admin`, status `Nonaktif`, riwayat tercatat berurutan), aktifkan kembali + kirim tautan setel sandi, cek kunci akun sendiri pada profil Super Admin, serta penolakan akses (`ADMIN` tidak melihat menu `Pengguna` dan akses ke `/admin/pengguna*` dialihkan ke `/admin`; `CLIENT` ke `/akun`; tamu ke `/masuk?next=%2Fadmin%2Fpengguna`).

### 2026-12-14 · T2.4 · antigravity (Gemini 4 Hydrogen High)
- Selesai: manajemen lead (`/admin/lead`, `/admin/lead/[id]`, `/admin/lead/baru`) + aktivasi menu `Lead` (`ready: true`) di `src/components/admin/nav-config.ts`. Mendukung daftar lead dengan tab status + jumlah, pencarian nama/telepon/email/pesan, filter penanggung jawab, paginasi (20/halaman), tampilan kartu responsif mobile + tabel desktop, detail lead (tautan WhatsApp/telepon/email, waktu persetujuan UU PDP, riwayat perubahan), ubah status & penugasan staf, serta pencatatan lead manual (WhatsApp/telepon/kantor/rujukan).
- Keamanan & peran: baca (`/admin/lead`, `/admin/lead/[id]`) memakai `requireRole(STAFF_ROLES)` (`STAFF`, `ADMIN`, `DIRECTOR`, `SUPER_ADMIN`); mutasi (`updateLead`, `createManualLead`, `/admin/lead/baru`) dibatasi `requireRole(["STAFF", "ADMIN", "SUPER_ADMIN"])` sehingga `DIRECTOR` hanya memiliki akses lihat (sesuai ARCHITECTURE.md §4). Semua fungsi service di `lead-admin.service.ts` memanggil `requireRole()` sendiri, memvalidasi penanggung jawab aktif non-klien, dan mencatat `ActivityLog` (`lead.update_status`, `lead.assign`, `lead.update`, `lead.create_manual`) tanpa PII.
- File disentuh: `src/lib/admin-labels.ts`, `src/lib/validation/lead.ts`, `src/server/services/lead-admin.service.ts`, `src/app/(admin)/admin/lead/actions.ts`, `src/app/(admin)/admin/lead/page.tsx`, `src/app/(admin)/admin/lead/[id]/page.tsx`, `src/app/(admin)/admin/lead/baru/page.tsx`, `src/components/admin/leads/lead-forms.tsx`, `src/components/admin/nav-config.ts`, `docs/PROGRESS.md`.
- Diverifikasi: `npm run lint`, `npm run typecheck`, `npm run format:check`, dan `npm run build` lulus (Node 24). Uji browser lokal (`prisma dev` PostgreSQL + Mailpit + `next start`): kirim form `/kontak` → muncul di `/admin/lead`, uji `STAFF` (filter/cari, mobile `390x844` tanpa overflow, ubah status & penugasan, riwayat tindak lanjut, buat lead manual di `/admin/lead/baru`), uji `DIRECTOR` (mode lihat, tanpa tombol tambah/simpan, akses `/admin/lead/baru` dialihkan ke `/admin`), uji `CLIENT` (dialihkan ke `/akun`) & tamu (dialihkan ke `/masuk?next=%2Fadmin%2Flead`), serta cek `ActivityLog` tanpa PII.

### 2026-12-14 · T2.3 · antigravity (Gemini 4 Hydrogen High)
- Selesai: pengelolaan layanan & paket (`/admin/layanan`, `/admin/layanan/kategori/[id]`, `/admin/layanan/paket/baru`, `/admin/layanan/paket/[id]`) + aktivasi menu `Layanan` (`ready: true`) di `src/components/admin/nav-config.ts`. Mendukung daftar kategori & paket (kartu responsif di mobile + tabel di desktop), tambah/ubah/aktifkan-nonaktifkan paket (`isActive`, tanpa hapus permanen), ubah kategori, peringatan perubahan slug, pratinjau harga rupiah (`packagePriceLabel`), serta tambah/ubah/hapus syarat dokumen (`PackageRequirement`).
- Keamanan & integritas: `requireRole(["ADMIN","SUPER_ADMIN"])` dipanggil di setiap halaman, server action, dan fungsi di `catalog-admin.service.ts`; validasi zod di `src/lib/validation/service.ts`; `updateTag(CATALOG_TAG)` di setiap mutasi; pencatatan `ActivityLog` (`category.update`, `package.create`, `package.update_price`, `package.update`, `package.activate`/`deactivate`, `package_requirement.*`); serta kunci baris `SELECT ... FOR UPDATE` di dalam transaksi `deleteRequirement` sebelum menghitung referensi `OrderDocument` agar aman dari race condition meski FK memakai `ON DELETE SET NULL`.
- File disentuh: `src/lib/validation/service.ts`, `src/server/services/catalog-admin.service.ts`, `src/app/(admin)/admin/layanan/actions.ts`, `src/app/(admin)/admin/layanan/page.tsx`, `src/app/(admin)/admin/layanan/kategori/[id]/page.tsx`, `src/app/(admin)/admin/layanan/paket/baru/page.tsx`, `src/app/(admin)/admin/layanan/paket/[id]/page.tsx`, `src/components/admin/services/{service-fields,toggle-package-button,category-form,package-form,package-requirements}.tsx`, `src/components/admin/nav-config.ts`, `docs/PROGRESS.md`.
- Diverifikasi: `npm run lint`, `npm run typecheck`, `npm run format:check`, dan `npm run build` semuanya lulus (Node 24). Uji browser lokal (`prisma dev` PostgreSQL + Mailpit + `next start`): onboarding `SUPER_ADMIN` (`/lupa-sandi` → Mailpit → `/setel-sandi` → `/masuk` → 2FA), `ADMIN` akses & ubah harga `Pendirian PT` (`Rp 3.500.000` → tampil di `/layanan/legal-perizinan/pendirian-pt`, lalu dikembalikan ke `0` / `Hubungi kami`), tambah/ubah/hapus syarat dokumen, nonaktifkan paket (`Paket Uji Sementara` → tidak tampil di publik), perlindungan UI & query `FOR UPDATE` saat syarat dipakai `OrderDocument`, `ActivityLog` tercatat, tampilan mobile `390x844` tanpa overflow, serta penolakan akses (`STAFF` dialihkan ke `/admin` dan menu Layanan tersembunyi; `CLIENT` ke `/akun`; tamu ke `/masuk`).
- Lingkungan uji: `prisma dev` (PGlite) dan Mailpit portabel karena Docker dan PostgreSQL standalone belum tersedia. Codex menjalankan ulang keempat pemeriksaan proyek setelah menormalkan akhir baris checkout Windows ke LF.

### 2026-12-14 · Serah terima T2.3 · claude-code → antigravity
**Model:** Gemini Pro (High) — 2.3 membentuk pola akses + cache untuk 2.4 & 2.5; keduanya boleh Gemini Pro (Low).

**Mulai dari** `feat/t2.2-admin-layout`, BUKAN `main` (PR Tahap 1–2 belum di-merge; ini pengecualian dari AGENTS.md §2):
`git fetch && git switch -c feat/t2.3-crud-layanan origin/feat/t2.2-admin-layout`

**Lingkup (PRD A-03):** `/admin/layanan` — daftar kategori & paket; tambah/ubah/nonaktifkan paket (nama, slug, ringkasan, deskripsi, harga mulai, catatan harga, estimasi, unggulan, urutan); ubah kategori; kelola syarat dokumen per paket. Lalu set `ready: true` untuk Layanan di `src/components/admin/nav-config.ts`.

**Wajib:**
- `requireRole(["ADMIN","SUPER_ADMIN"])` di setiap halaman, server action, dan service (layout tidak cukup).
- Alur action → zod (`src/lib/validation/`) → service → Prisma. Harga = integer rupiah (`src/lib/money.ts`).
- Setelah mengubah data panggil `updateTag(CATALOG_TAG)` agar halaman publik ikut berubah.
- Catat `ActivityLog` (mis. `package.update_price`).
- Tidak ada hapus permanen paket/kategori: pakai `isActive`. Syarat dokumen yang sudah dipakai `OrderDocument` jangan dihapus.
- Jangan ubah `prisma/schema.prisma`, `formSchema` (Tahap 3), atau kode auth. Mengubah slug mematikan URL lama — tampilkan peringatan.
- Next.js 16 dengan Cache Components: baca `node_modules/next/dist/docs/` dulu. Data dinamis di dalam `<Suspense>`. Di server action panggil `await headers()`/sesi sebelum menyentuh DB (lihat `session.ts`).

**Contoh pola:** `src/app/(admin)/admin/page.tsx`, `dashboard.service.ts`, `src/app/(public)/kontak/actions.ts`, `src/components/auth/fields.tsx`.

**Selesai bila:** `npm run lint && npm run typecheck && npm run format:check && npm run build` lulus (Node 24); diuji sebagai ADMIN (bisa) dan STAFF (ditolak); perubahan harga tampil di `/layanan`; catat di log ini, push, jangan merge. Trailer: `Agent: antigravity`, `Model: <model>`.

**Uji lokal:** Postgres 17 + Mailpit (penangkap email). Isi `.env` dari `.env.example`, `npx prisma migrate deploy`, `npm run db:seed` dengan `SEED_SUPER_ADMIN_EMAIL`, lalu `/lupa-sandi` → masuk → aktifkan 2FA.

### 2026-12-14 · T2.2 · claude-code (Sonnet)
- Selesai: layout `/admin` (sidebar, header, laci menu mobile, tautan lewati ke konten, halaman error) dan Ringkasan dari data asli: lead baru, order aktif, klien, paket aktif, 5 lead terbaru (tanpa telepon/email).
- Hak akses per peran ada di `dashboard.service.ts`; STAFF hanya menghitung order yang ditugaskan padanya.
- Diverifikasi di Chrome headless untuk STAFF, ADMIN, DIRECTOR, SUPER_ADMIN (menu & angka), plus tampilan 390 px.
- **Untuk 2.3–2.5:** setelah halaman dibuat, ubah `ready: true` di `src/components/admin/nav-config.ts`; halaman, action, dan service wajib `requireRole([...])` sendiri. Label status lead di `src/lib/admin-labels.ts`.

### 2026-12-14 · T2.1 · claude-code (Sonnet)
- Selesai: Better Auth 1.7.30 (email + sandi, verifikasi email wajib, reset sandi, 2FA TOTP + kode cadangan, rate limit). Halaman `/masuk`, `/masuk/dua-langkah`, `/daftar`, `/lupa-sandi`, `/setel-sandi`, `/akun`, `/akun/keamanan`, `/admin` (kerangka sementara; layout = 2.2, portal klien = Tahap 3). Penjaga akses: `requireUser()` / `requireRole()` di `src/server/auth/session.ts`; `src/proxy.ts` hanya pengalihan cepat, bukan keamanan.
- Migrasi `auth_two_factor_fields` (3 kolom `TwoFactor`). Dependensi baru: `better-auth`, `qrcode` + `@types/qrcode` (kode QR 2FA dibuat di server, rahasia tidak dikirim ke layanan luar).
- Diverifikasi: 20 skenario di Chrome headless dengan Postgres + Mailpit (alur super admin dari seed, 2FA, kode cadangan sekali pakai, klien, open redirect, peran via API diabaikan, rate limit, akun nonaktif).
- **Pemakaian di task lain:** setiap halaman, server action, dan service admin WAJIB memanggil `requireRole([...])` sendiri — layout tidak cukup.
- **Untuk 2.6 (review keamanan):** (1) daftar dengan email orang lain lalu pemiliknya mengeklik verifikasi → akun memakai sandi pendaftar; (2) rate limit disimpan di memori (cukup untuk 1 kontainer) dan mempercayai `cf-connecting-ip`, jadi aplikasi harus hanya bisa dicapai lewat Cloudflare Tunnel; (3) perlu pencatatan `ActivityLog` untuk kejadian auth.
- **Produksi:** SMTP wajib terisi, `BETTER_AUTH_SECRET` & `BETTER_AUTH_URL` benar. Alamat selain `BETTER_AUTH_URL` (mis. rumahlegal.my.id) sebaiknya di-redirect 301 ke domain utama.

### 2026-12-14 · T1.8 · claude-haiku-5-5
- Selesai: menu utama dan footer hanya memuat halaman yang sudah ada (Properti & Artikel dihapus dari menu utama, Cek Status dihapus dari footer; halaman bidang `/layanan/properti` tetap). Aksesibilitas: ikon dekoratif di tombol menu & tutup diberi `aria-hidden`; placeholder form dinaikkan ke warna teks biasa (3,1:1 → ≥4,5:1). Label `eyebrow` dipindah ke gold-800 karena gold-700 di atas sand hanya 4,4:1.
- Diverifikasi: crawl 27 tautan internal dari beranda → semua 200; setiap halaman HTML punya tepat satu h1; lint, typecheck, format, build lulus; tangkapan layar beranda desktop.
- Catatan: rasio kontras dihitung dari token di theme.css. Belum ada audit pembaca layar atau navigasi keyboard penuh — dianjurkan sebelum rilis.
- Status Rilis 1: semua task Tahap 1 selesai. Sebelum deploy CasaOS: isi NEXT_PUBLIC_* (kontak) di GitHub Variables, SMTP & LEAD_NOTIFY_EMAIL di .env, dan pertanyaan terbuka #1–#10 (terutama tinjauan tim hukum atas Privasi & S&K).

### 2026-12-14 · T1.7 · claude-code (Opus)
- Selesai: `pageMetadata()` di `src/lib/seo.ts` (judul, deskripsi, URL kanonis, Open Graph + Twitter dengan gambar) dipakai di semua halaman publik termasuk kategori & paket. `robots.txt` (blokir /admin, /akun, /api/, /masuk, /daftar), `sitemap.xml` (7 halaman statis + kategori & paket dari database, tetap jalan bila database gagal), gambar OG 1200×630, ikon SVG merek (favicon bawaan dihapus). JSON-LD: LegalService/ProfessionalService + WebSite di beranda, BreadcrumbList otomatis lewat `PageHero`, Service di halaman paket, FAQPage di /faq — diserialisasi aman (`<` di-escape).
- Diverifikasi dengan seed: 8 halaman punya title, canonical, og:title, og:image; semua blok JSON-LD valid; sitemap 27 URL; build dengan `NEXT_PUBLIC_SITE_URL=https://rumahlegal.com` → URL absolut benar di sitemap, robots, og:image.
- Keputusan: sitemap dinamis (ƒ) karena katalog ada di database; data tetap di-cache. Gambar OG memakai font bawaan ImageResponse (tanpa file font tambahan).
- Setelah live: daftarkan `https://rumahlegal.com/sitemap.xml` di Google Search Console (perlu login pemilik).

### 2026-12-14 · T1.6 · claude-code (Opus)
- Selesai: `docs/COPYWRITING.md` (suara & nada, larangan klaim, istilah baku, format, tombol, pesan sistem; dirujuk dari AGENTS.md §6). Deskripsi untuk 16 paket di seed. Istilah diseragamkan ke "Kementerian Hukum". Teks yang menjanjikan fitur belum ada dihapus: 3 jawaban FAQ (akun klien, kode order, cek status), catatan "segera tersedia" di halaman paket, kalimat "dalam pembangunan" di 404, klaim konsultasi gratis (T1.4).
- Diverifikasi: lint, typecheck, format, build lulus; seed ulang → 16/16 paket berdeskripsi; FAQ baru tampil; tangkapan layar halaman paket.
- Catatan deploy: seed tidak menimpa data lama. Basis data yang sudah di-seed sebelum T1.6 perlu `SEED_FORCE_UPDATE=true` untuk mendapat teks baru (produksi belum pernah di-seed, jadi aman).
- Belum: menu Properti, Artikel, dan Cek Status Order masih menuju 404 (fiturnya di Tahap 3–4) — ditangani di T1.8.

### 2026-12-14 · T1.5 · claude-code (Opus)
- Selesai: `/faq` (dari tabel Faq, akordeon `<details>` yang jalan tanpa JavaScript), `/kebijakan-privasi` (8 bagian mengikuti UU PDP: pengendali, data, tujuan & dasar, pihak penerima, penyimpanan & masa simpan, hak subjek data, insiden, perubahan), `/syarat-ketentuan` (10 bagian). Komponen `LegalDocument` (daftar isi lengket + bagian bernomor), utilitas `legal-prose`, `listFaqs()`. Link FAQ di footer.
- Diverifikasi: lint, typecheck, build lulus (privasi & S&K statis ○, FAQ ◐); tangkapan layar desktop & mobile dengan seed.
- Keputusan: isi kebijakan privasi disesuaikan dengan perilaku aplikasi (server sendiri di Indonesia, tanpa cookie pelacak, peta baru dimuat setelah diklik). Pasal UU PDP tidak dikutip per nomor agar tidak salah rujuk. Kedua dokumen ditandai RANCANGAN di kode dan Pertanyaan Terbuka #10.
- Untuk T1.6: jawaban FAQ seed "datang ke kantor" dan "memantau progres" menyebut akun klien & cek status yang baru ada di Tahap 3 — tinjau ulang. Bagian privasi tentang akun/dokumen menggambarkan Tahap 3; pastikan tetap benar saat fitur itu dibuat (tautan sementara, log akses).

### 2026-12-14 · T1.4 · claude-code (Opus)
- Selesai: `/kontak` — form lead (nama, telepon/WA, email opsional, layanan diminati, pesan, persetujuan UU PDP), kontak langsung, peta Google yang baru dimuat setelah diklik. Alur: server action → honeypot → rate limit (5/15 menit per IP, `cf-connecting-ip`) → zod (`src/lib/validation/lead.ts`) → `lead.service.ts` (simpan + `consentAt`) → email notifikasi teks polos (`src/server/email/mailer.ts`, nodemailer). `?layanan=<slug>` memilih paket otomatis.
- Diverifikasi dengan Postgres + Mailpit, form dikirim via POST tanpa JavaScript: isian kosong → error per kolom; isian valid → tersimpan + email ke LEAD_NOTIFY_EMAIL dengan reply-to pengirim; honeypot → tidak disimpan; slug palsu → `serviceInterest` kosong; kiriman ke-6 dari IP sama → diblokir. Tangkapan layar desktop & mobile.
- Keputusan: dependensi baru `nodemailer` (SMTP standar, tanpa install script, membawa tipe sendiri). SMTP belum diatur → email dilewati dan dicatat di log, lead tetap tersimpan. Rate limit di memori (cukup untuk satu instance). Peta tanpa API key dan tanpa cookie pihak ketiga sebelum diklik.
- Belum: link "Kebijakan Privasi" di form masih 404 sampai T1.5. Variabel baru `LEAD_NOTIFY_EMAIL` (opsional, fallback ke NEXT_PUBLIC_CONTACT_EMAIL).

### 2026-12-14 · T1.2 · claude-code (Opus)
- Selesai: `/tentang` — profil + fakta perusahaan, visi & misi, nilai, legalitas (akta No. 16, SK AHU + tanggal, NIB "dalam proses"), tabel KBLI, tim dari database, alamat kantor. Data legal & KBLI di `src/lib/site.ts` (`company.legal`, `company.businessFields`); `listTeamMembers()` di content.ts.
- Diverifikasi: lint, typecheck, build lulus (/tentang = ◐); tangkapan layar dengan seed + anggota tim uji (dihapus setelahnya).
- Keputusan: visi-misi ditulis sebagai rancangan (Pertanyaan Terbuka #7). Tidak ada nama tim/pendiri karangan; nama notaris, data pribadi pendiri, dan modal tidak ditampilkan. Nama kegiatan KBLI mengikuti PRD §1 (disusun dari akta).

### 2026-12-14 · T1.1 · claude-code (Opus)
- Selesai: Beranda — hero navy + kartu legalitas (SK AHU, kedudukan), 4 bidang layanan dari database, "Mengapa Kami" (4 poin), alur kerja 4 langkah, layanan populer (`isFeatured`), testimoni, pita CTA. `src/server/services/content.ts` (`listTestimonials`, tag `content`), komponen `SectionHeading`.
- Diverifikasi: lint, typecheck, build lulus (/ = ◐); tangkapan layar desktop & mobile dengan data seed; bagian testimoni diuji dengan data uji lalu dihapus.
- Keputusan: tidak ada testimoni atau angka statistik karangan. Bagian testimoni tersembunyi sampai admin menambahkan testimoni asli (Tahap 4.5). Klaim di "Mengapa Kami" hanya hal yang benar sekarang (pantau progres daring belum disebut karena baru ada di Tahap 3).
- Untuk task lain: Tahap 2/4 yang mengubah testimoni wajib memanggil `updateTag(CONTENT_TAG)`.

### 2026-12-14 · T1.3 · claude-code (Opus)
- Selesai: `/layanan` (grid kategori), `/layanan/[kategori]` (deskripsi + kartu paket), `/layanan/[kategori]/[paket]` (syarat dokumen, biaya/"Hubungi kami", perkiraan waktu, CTA ke `/kontak?layanan=<slug>` dan WhatsApp). `src/server/services/catalog.ts` (`"use cache"` + tag `catalog`, cacheLife hours). Komponen pakai-ulang: `PageHero` + `Breadcrumbs`, `CategoryCard`, `PackageCard`, `ServiceIcon`, `ConsultCta`, `Paragraphs`. 404 khusus grup `(public)` (header tidak dobel) dan `error.tsx` bermerek.
- Diverifikasi: build tanpa database lulus (rute ◐ Partial Prerender); dengan Postgres + seed semua halaman tampil (tangkapan layar desktop & mobile); paket dengan kategori salah → 404; database mati → halaman "Gangguan sementara" tanpa detail teknis.
- Keputusan: data katalog dibaca saat request (`await connection()` di dalam `<Suspense>`) karena tidak ada database saat build di CI/Docker; datanya tetap di-cache. Konsekuensinya, slug yang tidak ada mengembalikan HTTP 200 + `noindex` (soft 404), bukan 404 — kerangka halaman sudah terkirim sebelum database dicek. Rute yang benar-benar tidak ada tetap 404.
- Untuk task lain: T1.4 membaca `?layanan=<slug>` untuk mengisi form. Tahap 2 (CRUD layanan) wajib memanggil `updateTag(CATALOG_TAG)` setelah menyimpan.

### 2026-12-14 · T0.8 · claude-code (Opus)
- Selesai: `prisma/seed.ts` + `prisma/seed/data.ts` — 4 kategori sesuai KBLI akta (Legal & Perizinan 69102, Konsultasi Pajak 69202, Konsultasi Bisnis 70209, Properti 68111/68210), 16 paket dengan definisi formulir & 32 syarat dokumen, 5 FAQ, 4 kategori artikel, 3 pengaturan, akun SUPER_ADMIN opsional. Seed dibundel (`npm run build:seed`) ke image sebagai `/app/seed.mjs`. `src/lib/money.ts` (format Rupiah, harga 0 = "Hubungi kami").
- Diverifikasi: seed ke Postgres 17 (run pertama membuat semua data; run kedua melewati semua); di dalam image produksi; mode `SEED_FORCE_UPDATE` memperbarui 16 paket & 32 syarat; email admin dinormalisasi ke huruf kecil; lint, typecheck, format, build lulus.
- Keputusan: seed tidak menimpa data yang ada (kecuali SEED_FORCE_UPDATE); semua harga 0 sampai pemilik memberi harga resmi; `@prisma/adapter-pg` ikut dibundel di seed karena tidak ada di node_modules standalone.
- Untuk Tahap 1: slug kategori = `legal-perizinan`, `konsultasi-pajak`, `konsultasi-bisnis`, `properti` (sama dengan `serviceNav` di src/lib/site.ts). Format `formSchema` = tipe `FormFieldDef` di prisma/seed/data.ts — pindahkan ke `src/lib/validation/` saat T3.3.

### 2026-12-14 · T0.7 · claude-code (Opus)
- Selesai: grup rute `(public)` dengan layout (skip link, header, footer, tombol WhatsApp); header lengket (bayangan saat scroll), menu desktop dengan penanda aktif, menu mobile (shadcn Sheet); footer navy 4 kolom + nomor SK AHU; halaman 404 bermerek; wordmark sementara; `src/lib/site.ts` (identitas, kontak, menu); varian Button merek `gold`, `outline-navy`, `outline-light`, ukuran `cta` (44px).
- Diverifikasi: format, lint, typecheck, build lulus; tangkapan layar desktop/mobile/404 dengan Chromium headless; HTML beranda berisi `aria-current="page"` pada Beranda; `/tidak-ada` → status 404; link wa.me terbentuk.
- Keputusan: komponen yang memakai `usePathname` dibungkus `<Suspense>` dengan fallback tanpa penanda aktif (wajib di Next 16 + Cache Components). Kontak (`NEXT_PUBLIC_*`) tertanam saat build → diatur lewat GitHub Variables; nanti bisa dipindah ke tabel `Setting`.
- Belum: halaman Layanan/Properti/Artikel/Tentang/Kontak (Tahap 1) — menu sudah mengarah ke sana dan sementara berakhir di 404.

### 2026-12-14 · T0.6 · claude-code (Opus)
- Selesai: `.github/workflows/publish.yml` (image amd64+arm64 ke ghcr.io; tag `main`/`sha-*` dari main, `X.Y.Z`/`X.Y`/`latest` dari tag `v*`); CI diperkuat: job Docker build, cek PDF, dan cek skema Prisma vs migrasi memakai Postgres sementara. Actions dinaikkan ke versi mayor terbaru (checkout/setup-node v7, docker/* v4–v7).
- Diverifikasi: actionlint (termasuk shellcheck) bersih; `prisma migrate diff` exit 0 saat sinkron dan exit 2 saat skema diubah tanpa migrasi (diuji lalu dikembalikan).
- Belum: workflow belum pernah jalan di GitHub (baru jalan setelah branch masuk/PR dibuka); T0.7 layout, T0.8 seed.
- Keputusan: produksi memakai tag rilis `v*` (latest), bukan `main`; prisma.config membaca `SHADOW_DATABASE_URL` bila ada (khusus CI).
- Perlu tindakan pemilik: atur visibilitas package ghcr (publik atau login di CasaOS); aktifkan branch protection `main`.

### 2026-12-14 · T0.5 · claude-code (Opus)
- Selesai: Dockerfile multi-stage (node:24-slim + openssl, user non-root, HEALTHCHECK), entrypoint yang menjalankan `prisma migrate deploy` lalu server, docker-compose.yml produksi (app, db Postgres 17, cloudflared, backup harian), override lokal, .env.production.example, endpoint `/api/health`, migrasi awal `20261214071924_init`, docs/DEPLOY.md.
- Diverifikasi: image dibangun (± 740 MB); stack jalan; migrasi teraplikasi (26 tabel); `/api/health` 200 saat DB hidup dan 503 saat DB mati; app berjalan sebagai uid 1000; backup menghasilkan dump berisi 26 tabel; compose menolak jalan bila POSTGRES_PASSWORD/TUNNEL_TOKEN kosong.
- Belum: T0.6 workflow build & publish image ke ghcr.io; T0.7 layout; T0.8 seed.
- Keputusan: `src/server/db.ts` membuat PrismaClient secara lazy (build tidak butuh DATABASE_URL); Prisma CLI produksi dipasang terpisah di /opt/migrate (versi dikunci di docker/migrate/package.json — naikkan bersama package.json utama); backup pertama ditunda 2 menit.
- Masalah diketahui: image cukup besar karena Prisma CLI (± 200 MB) — bisa dioptimalkan nanti.

### 2026-12-14 · T0.4 · claude-code (Opus)
- Selesai: Next.js 16.5 + React 19 + TS strict + Tailwind v4 + shadcn (radix, preset nova) + Prisma 7.10 (adapter pg) + zod + Prettier. Script npm: dev, build, lint, typecheck, format, check, db:*. `src/server/db.ts`, layout dengan font Playfair Display + Inter, halaman sementara.
- Diverifikasi: lint, typecheck, format:check, build lulus; server standalone menyajikan halaman (lang id, token navy masuk CSS).
- Belum: T0.5 Docker, T0.6 CI publish image, T0.7 layout, T0.8 seed.
- Keputusan: Cache Components aktif → halaman publik pakai `"use cache"`, bukan ISR lama; `allowScripts` npm untuk prisma/esbuild; prisma.config memakai URL placeholder bila DATABASE_URL kosong (agar generate jalan di CI/Docker).
- Masalah diketahui: `next dev` menulis blok otomatis ke AGENTS.md (sudah disertakan, biarkan); shadcn memakai paket `cn` (resmi dari shadcn-ui) sebagai pengganti clsx+tailwind-merge.

### 2026-12-14 · T0.1–T0.3 · claude-code (Opus)
- Selesai: docs/ARCHITECTURE.md + ADR 0001–0006; prisma/schema.prisma (25 model, valid di Prisma 7), prisma.config.ts, .env.example, docs/DATABASE.md; src/styles/theme.css, docs/DESIGN-SYSTEM.md, docs/design/preview.html.
- Belum: T0.4–T0.8. T0.4 harus mengimpor `src/styles/theme.css` dari `globals.css` dan memuat font Playfair Display + Inter via next/font (`--font-playfair`, `--font-inter`).
- File disentuh: docs/, prisma/, prisma.config.ts, .env.example, src/styles/theme.css, AGENTS.md, .gitignore, CI (Node 24).
- Keputusan: Better Auth (bukan Auth.js); file di volume lokal lewat StorageDriver (bukan MinIO); Prisma dikunci ke v7 (v8 masih RC); waktu tampil WITA; emas #B8975A tidak boleh untuk teks di latar terang (pakai gold-700/800).
- Masalah diketahui: Node.js belum terpasang di mesin pengembang (pakai container node:24); push dari sesi Claude Code belum punya kredensial GitHub; image node:24-slim butuh openssl untuk Prisma.

### 2026-12-14 · Persiapan repo · claude-code (Opus)
- Selesai: PRD, planning bertahap dengan padanan model 3 agent, AGENTS.md, alur kerja multi-agent, template GitHub.
- Belum: semua task Tahap 0 (belum ada kode).
- Keputusan: hosting CasaOS (container saja), image via GitHub Actions → ghcr.io; storage MinIO; npm. (Diperbarui di T0.1: storage volume lokal, auth Better Auth — lihat docs/adr/.)

## Pertanyaan Terbuka

1. Daftar paket layanan + harga
2. Nomor WhatsApp, email, jam operasional
3. Logo
4. Domain + Cloudflare
5. Properti & payment gateway: sejak awal atau menyusul?
6. Spesifikasi server CasaOS (RAM/CPU/disk)
7. Visi & misi di /tentang masih **rancangan** — mohon dikonfirmasi atau diganti (src/app/(public)/tentang/page.tsx)
8. Data tim (nama, jabatan, bio, foto) untuk /tentang — bagian Tim tersembunyi sampai diisi
9. Nomor NIB setelah terbit — isi `company.legal.nib` di src/lib/site.ts
10. **Kebijakan Privasi & Syarat Ketentuan masih RANCANGAN** — wajib ditinjau tim hukum sebelum peluncuran. Terutama: masa simpan lead 2 tahun, batas tanggung jawab (maks. biaya jasa), forum sengketa PN Banjarmasin, dan ketentuan uang muka/pengembalian dana.
- Status order (T3.1): menurut ARCHITECTURE.md §5, order berstatus `NEEDS_REVISION` tidak bisa dibatalkan klien maupun admin. Apakah memang begitu?
- Dokumen hasil (T3.2): klien baru bisa mengunduhnya setelah order berstatus Selesai. Bila klien perlu melihat hasil lebih awal (mis. draf akta), mohon dikonfirmasi.
- Kuota unggahan: batasnya per order (200 file × 10 MB), belum ada total per klien. Perlu dibatasi sesuai kapasitas disk CasaOS?
- Saat klien mengirim perbaikan, tim tidak menerima email (hanya klien). Perlu ditambahkan?
- Properti publik (T4.4): alamat lengkap dan koordinat tepat disembunyikan total dari publik hingga ada persetujuan pemilik; bila kelak dibutuhkan, apakah perlu kolom boolean `showExactLocation` pada `Property`?
- Artikel awal (T4.6): seluruh 7 artikel seed disiapkan sebagai draf dengan tanda `[Perlu verifikasi sebelum terbit: ...]`; mohon pemilik meninjau dan menerbitkan lewat `/admin/konten`.
- Rekening & Midtrans (T5.2–T5.3): isi rekening bank resmi di `/admin/pembayaran`, serta kunci Midtrans sandbox/produksi (`MIDTRANS_SERVER_KEY`, `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION`) bila fitur bayar online diaktifkan. Saat status PKP sudah aktif kelak, aturan tanpa PPN pada modul invoice (T5.1) perlu ditinjau ulang.
- Booking (T5.5): batas minimum pembatalan mandiri klien sebelum jadwal dimulai saat ini tidak dikunci (dapat dibatalkan hingga sebelum waktu mulai); mohon konfirmasi bila diinginkan tenggat pembatalan khusus (mis. H-1).
