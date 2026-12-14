# ADR 0002 — Hosting & Deploy

**Status:** Diterima · **Tanggal:** 2026-12-14

## Konteks
Server CasaOS milik sendiri dipakai **hanya untuk hosting**. Domain `rumahlegal.com` (utama) dan `rumahlegal.my.id` dikelola di Cloudflare.
Agent tidak boleh membutuhkan akses ke server.

## Keputusan
1. **Build di GitHub Actions**, bukan di server. Saat merge ke `main`, workflow membangun image multi-arsitektur (amd64 + arm64) dan mendorongnya ke `ghcr.io/linedigitalhost/rumah-legal`.
   - Tag: `main` dan `sha-<commit>` setiap merge; `vX.Y.Z` + `latest` saat rilis (tag git).
2. **CasaOS menjalankan `docker-compose.yml`** berisi: `app`, `db` (PostgreSQL 17), `cloudflared`, `backup`.
3. **Migrasi database** dijalankan otomatis saat container `app` start (`prisma migrate deploy`), sebelum server menerima request.
4. **Akses publik via Cloudflare Tunnel** — tidak ada port router yang dibuka. Lihat [DOMAIN.md](../DOMAIN.md).
5. **Rahasia** (`DATABASE_URL`, `BETTER_AUTH_SECRET`, SMTP, `TUNNEL_TOKEN`) hanya ada di file `.env` di CasaOS. Repo hanya berisi `.env.example`.
6. **Update**: produksi mengikuti tag `latest` (rilis), bukan `main`. Update manual dari dashboard CasaOS atau otomatis dengan Watchtower yang dibatasi ke container `app`.
7. **Backup**: `pg_dump` harian + arsip folder file, simpan 14 hari di server; salinan mingguan ke luar server (lokasi ditentukan pemilik).
8. **Health check**: `/api/health` (cek koneksi DB) dipakai oleh Docker `healthcheck`.

## Alasan
- Server rumah/kantor sering bertenaga kecil; build Next.js berat dan tidak perlu terjadi di sana.
- Image berversi memudahkan rollback: cukup kembali ke tag sebelumnya.
- Tunnel menghindari IP publik, port forwarding, dan sertifikat manual.

## Konsekuensi
- Butuh visibilitas package ghcr: bila repo privat, CasaOS perlu login `docker login ghcr.io` dengan token *read:packages*.
- Ketersediaan website bergantung pada listrik & internet lokasi server — pertimbangkan UPS.
