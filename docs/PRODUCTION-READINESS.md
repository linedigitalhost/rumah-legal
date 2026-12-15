# Verifikasi Kesiapan Produksi · Tahap 6.5 (#37)

- Baseline: `main` d6ed89b (PR #34). Tanggal pemeriksaan: 15 Des 2026, sekitar 12.00 UTC (19.00 WITA).
- Metode: **baca-saja**. Tidak ada perubahan pada container, `.env`, database produksi, tunnel, atau pengaturan Cloudflare. Pemulihan backup dilakukan ke container PostgreSQL terpisah yang langsung dihapus.

## Hasil per Area

| Area | Hasil | Status |
|------|-------|--------|
| Domain utama | `https://rumahlegal.com` dan `www` menjawab 200, sertifikat valid sampai 14 Mar 2027 | ✅ |
| Redirect HTTP → HTTPS | `http://rumahlegal.com/` menjawab 200 langsung, tanpa redirect; tanpa HSTS | ❌ Keputusan pemilik (lihat F1 di [SECURITY-REVIEW.md](SECURITY-REVIEW.md)) |
| Domain `rumahlegal.my.id` | Tidak terjangkau (tidak ada sertifikat atau respons) | ❓ Pemilik perlu memastikan: dialihkan atau tidak dipakai |
| Subdomain staging dan sandbox | `staging.rumahlegal.com` dan `sandbox.rumahlegal.com` tidak resolve | ❓ Belum ada keputusan |
| Health | `/api/health` → `{"status":"ok","database":"ok"}` | ✅ |
| Revision | Image `sha-d6ed89b` sama dengan `main` d6ed89b | ✅ |
| Container app dan db | `rumah-legal-app-1` dan `rumah-legal-db-1` healthy; backup dan cloudflared Up | ✅ |
| Tunnel | Cloudflared terhubung ke edge `cgk01` (Jakarta) | ✅ Dengan catatan: image `cloudflare/cloudflared:latest` belum di-pin |
| Penyimpanan | 210 GB bebas dari 466 GB; backup 576 KB | ✅ |
| Backup terjadwal | Berjalan setiap hari 02.00 WITA, retensi 14 hari (log: `[backup] aktif`) | ✅ |
| Pemulihan database | `db-pra-pr34-20261215-190359.dump` dipulihkan ke container PostgreSQL 17 terpisah tanpa error; 2 pengguna, 16 paket, migrasi terakhir `20261215040000_add_booking_slots` | ✅ Diuji |
| Pemulihan berkas | Arsip `files-*.tar.gz` yang ada **kosong** (hanya folder `files/`) karena dibuat sebelum ada berkas. Berkas 3 PDF di volume (11.23 UTC) belum ada di arsip mana pun. Perintah arsip sudah diverifikasi bisa membaca berkas itu (baca-saja). | ⚠️ Belum teruji dengan isi; lihat langkah berikutnya |
| Salinan di luar server | Tidak ada. `DEPLOY.md` meminta salinan mingguan | ❌ Keputusan pemilik |
| Google Analytics 4 | Tidak ada kode GA/gtag/GTM di repo dan tidak ada variabel di `.env.production.example` | ❌ Butuh ID pengukuran dari pemilik dan keputusan persetujuan cookie (UU PDP) |
| Pembayaran Duitku | Mode sandbox (`DUITKU_IS_PRODUCTION=false`), proyek `DS40660`. Transaksi uji masih **Pending**; invoice belum berstatus PAID; tidak ada callback yang masuk | ❌ Blocker: status PAID belum terverifikasi |

## Temuan Tambahan

1. **Berkas uji di produksi.** Volume `files` berisi 3 PDF dokumen order (KTP pendiri, NPWP, bukti alamat) yang diunggah 15 Des 19.23 WITA dari akun uji `ppat.aditya@gmail.com`. Pemilik perlu memastikan apakah itu data uji. Bila ya, hapus lewat admin (tidak dilakukan di sini, karena penghapusan permanen butuh persetujuan). Bila dokumen itu nyata, perlakukan sesuai UU PDP.
2. **Compose produksi tidak sama dengan repo.** `/DATA/AppData/rumah-legal/docker-compose.yml` belum memakai `profiles: [tunnel]` dan `TUNNEL_TOKEN` masih opsional, sedangkan repo mewajibkannya. Perubahan belum dilakukan. Sinkronkan saat maintenance berikutnya.
3. **Berkas `.deploy.lock`** (kosong, 0 byte) ada di folder produksi sejak 15 Des 09.11 UTC. Asalnya belum diketahui. Pemilik perlu memastikan tidak ada proses yang tertahan.
4. **Izin dump backup** `644`, berisi data pribadi (lihat F5 di [SECURITY-REVIEW.md](SECURITY-REVIEW.md)).

## Langkah Berikutnya (Setelah Keputusan Pemilik)

1. **Setelah backup 16 Des 02.00 WITA**, verifikasi arsip `files-20261216-*.tar.gz` berisi 3 PDF di atas, lalu pulihkan ke volume uji. Ini menutup celah "pemulihan berkas belum teruji".
2. Pin image `cloudflared` ke versi tertentu.
3. Putuskan: HTTPS redirect + HSTS, salinan backup di luar server, GA4 (dan banner persetujuan), status `rumahlegal.my.id`, dan subdomain staging/sandbox.
4. Setelah uji sandbox Duitku lolos (invoice menjadi PAID), pemeriksaan pembayaran dinyatakan selesai.

## Yang Tidak Dilakukan

- Tidak ada deploy, restart, perubahan `.env`, perubahan DNS/Cloudflare, atau penghapusan data.
- Tidak ada pembayaran riil dan tidak ada akun atau data klien nyata yang dipakai.
