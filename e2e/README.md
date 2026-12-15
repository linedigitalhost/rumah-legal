# Pengujian E2E Playwright (T6.1)

Rangkaian uji ini menggunakan Chromium Playwright headless terhadap build lokal yang berjalan dengan **PostgreSQL khusus E2E**, direktori `STORAGE_DIR` terisolasi, SMTP mock lokal, dan akun/berkas sintetis.

## Penjaga Keamanan (Fail-Closed)

Sebelum membuka koneksi database atau menyentuh data (`Setting`, akun, order), [e2e-guard.ts](./fixtures/e2e-guard.ts) dan [global-setup.ts](./global-setup.ts) memaksa syarat berikut:

1. `E2E_ALLOW_MUTATION="1"` disetel secara eksplisit.
2. `E2E_BASE_URL` menunjuk ke host loopback (`localhost`, `127.0.0.1`, atau `::1`).
3. `DATABASE_URL` menunjuk ke host loopback **dan** nama database khusus E2E (berakhiran `_e2e` atau berawalan `e2e_`, misalnya `rumahlegal_e2e`). Database `template1`, `postgres`, maupun `rumahlegal` otomatis ditolak.
4. `STORAGE_DIR` terisi dan tidak mengarah ke path produksi (`/DATA/AppData/...` atau `./.data/files`).
5. `SMTP_HOST` menunjuk ke host loopback (`127.0.0.1` / `localhost`).
6. `DUITKU_IS_PRODUCTION` bukan `"true"`.

## Menjalankan Secara Lokal (Terisolasi)

1. Jalankan PostgreSQL terpisah (mis. port `5439`) dan buat database khusus `rumahlegal_e2e`:
   ```sql
   CREATE DATABASE rumahlegal_e2e;
   ```
2. SMTP tiruan sudah bawaan: `global-setup.ts` menjalankan [mock-smtp.ts](./fixtures/mock-smtp.ts) di `127.0.0.1:SMTP_PORT` dan mengosongkan `E2E_SMTP_LOG` di awal setiap run. Setel `E2E_EXTERNAL_SMTP=1` bila memakai mock sendiri.
3. Siapkan `.env` sementara khusus uji (JANGAN commit):
   ```dotenv
   E2E_ALLOW_MUTATION="1"
   E2E_BASE_URL="http://localhost:3101"
   E2E_PORT="3101"
   DATABASE_URL="postgres://postgres:postgres@localhost:5439/rumahlegal_e2e?sslmode=disable"
   BETTER_AUTH_SECRET="t6-e2e-isolated-secret-key-at-least-32bytes"
   BETTER_AUTH_URL="http://localhost:3101"
   NEXT_PUBLIC_SITE_URL="http://localhost:3101"
   STORAGE_DIR="./.data/e2e-storage"
   SMTP_HOST="127.0.0.1"
   SMTP_PORT="2526"
   E2E_SMTP_LOG="./.data/e2e-mails.jsonl"
   MAIL_FROM="Rumah Legal Uji <no-reply@rumahlegal.test>"
   ```
4. Terapkan migrasi, build aplikasi, lalu jalankan E2E:
   ```bash
   npx prisma migrate deploy
   npm run build
   npm run test:e2e
   ```

## Catatan Payment Gateway Sandbox

Callback sandbox Duitku membutuhkan host publik yang dapat dijangkau oleh server Duitku. Di lingkungan localhost terisolasi, pembayaran manual transfer + verifikasi `ADMIN` (`PAID`) + unduh Invoice/Kwitansi PDF diuji end-to-end, sedangkan callback Duitku sandbox asli dilaporkan terpisah (`PAID` via callback sandbox Duitku belum terverifikasi di host lokal).

## CI

Job `E2E Playwright` di `.github/workflows/ci.yml` menjalankan suite ini untuk setiap PR dengan PostgreSQL sementara milik runner, storage dan SMTP tiruan lokal, serta data sintetis. Tidak ada rahasia atau layanan luar yang dipakai.
