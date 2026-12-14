# ADR 0003 — Autentikasi

**Status:** Diterima · **Tanggal:** 2026-12-14 · Menggantikan usulan "Auth.js" di PRD versi awal.

## Konteks
Dua jenis pengguna (klien dan staf) dengan lima peran. Data klien bersifat rahasia (dokumen legal, KTP).
Harus self-hosted — tidak bergantung pada layanan auth pihak ketiga.

## Keputusan
Gunakan **Better Auth** dengan adapter Prisma.

- Metode: **email + kata sandi**; reset sandi via email. Pendaftaran tidak meminta sandi: sandi pertama disetel lewat tautan di email (sekaligus verifikasi email). Lewat HTTP hanya tautan setel sandi yang dibuka; aksi lain lewat server action.
- Opsional nanti: login Google untuk klien.
- Sesi disimpan di database (tabel `Session`), cookie `httpOnly`.
- Peran disimpan di kolom `User.role` (enum `Role`). Pendaftaran publik **selalu** menghasilkan `CLIENT`; peran staf hanya diberikan oleh `SUPER_ADMIN`.
- Staf wajib mengaktifkan **2FA (TOTP)** sebelum bisa membuka `/admin` (diterapkan di Tahap 2).
- Rate limit bawaan Better Auth aktif untuk semua endpoint auth.
- Akun `SUPER_ADMIN` pertama dibuat lewat skrip seed dengan email dari env, kata sandi dibuat sendiri oleh pemilik saat login pertama.

## Alasan
- Better Auth berbasis TypeScript, menyimpan semua data di Postgres kita, dan punya fitur 2FA serta rate limit bawaan — lebih sedikit kode keamanan buatan sendiri.
- Auth.js juga mungkin, tetapi dukungan email+sandi dan 2FA-nya perlu lebih banyak kode tambahan.

## Konsekuensi
- Tabel `User`, `Session`, `Account`, `Verification` mengikuti format Better Auth. Bila versi Better Auth menuntut kolom tambahan, jalankan generator skemanya dan sesuaikan `schema.prisma` di task tersendiri.
- Helper `requireRole(...)` di `src/server/auth` menjadi satu-satunya cara memeriksa akses di server.
