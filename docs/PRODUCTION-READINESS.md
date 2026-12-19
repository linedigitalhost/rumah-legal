# Verifikasi Kesiapan Produksi · Tahap 6.5 (#37)

- Baseline: `main` d6ed89b (PR #34). Pemeriksaan dilakukan 15 Des 2026. Status **selesai 19 Des 2026** dengan penundaan yang diputuskan pemilik (lihat bagian di bawah).
- Metode: **baca-saja** terhadap produksi. Tidak ada perubahan pada container, konfigurasi, database produksi, tunnel, atau pengaturan CDN. Uji pemulihan dilakukan ke container PostgreSQL terpisah yang langsung dihapus.
- Detail operasional (alamat server, nama container, dan data uji) sengaja tidak dicantumkan di repo publik.

## Pembaruan 19 Des 2026

Perubahan produksi berikut diminta pemilik dan sudah diuji:

| Area | Hasil |
|------|-------|
| HTTPS dan HSTS | ✅ HTTP dialihkan 301 ke HTTPS. HSTS 6 bulan dengan `includeSubDomains`, tanpa preload |
| `www` | ✅ Dialihkan 301 ke domain utama; path dan query terbawa |
| `rumahlegal.my.id` | ✅ Dialihkan 301 ke `rumahlegal.com` (termasuk `www` dan HTTP); path dan query terbawa, sertifikat valid |
| Salinan backup di luar server | ✅ Google Drive, terenkripsi sebelum diunggah, harian pukul 03.00 WITA, retensi 30 hari. Dump diunduh kembali dan didekripsi: identik dengan salinan lokal, `pg_restore --list` membaca 28 tabel |
| Arsip berkas (uploads) | ✅ Arsip terbaru di Drive terbaca dan berisi berkas |
| Pembayaran online (Duitku) | ⏸️ **Dinonaktifkan** atas keputusan pemilik. Tombol tersembunyi, inisiasi ditolak, callback dijawab 503. Transfer bank manual tetap berjalan |
| Sumber IP (F2) | ✅ PR #48 sudah di-merge dan berjalan di produksi |
| Izin backup lokal | ✅ Hanya pemilik dan grup yang bisa membaca; backup baru memakai izin yang sama (`umask 027`) |
| Berkas privat di penyimpanan | ✅ Permintaan tanpa login ditolak (401) untuk semua berkas |

Keputusan pemilik:

- **GA4:** ditunda. Saat dikerjakan, perlu ID pengukuran, keputusan persetujuan cookie, dan penyesuaian CSP serta Kebijakan Privasi.
- **Subdomain staging/sandbox:** dilewati.
- **Berkas di penyimpanan produksi:** diperlakukan sebagai data pribadi nyata. Tidak dihapus, tetap privat, dan tidak dipakai untuk pengujian.
- **Pelunasan Duitku:** ditunda sampai pembayaran online diaktifkan lagi; **wajib lolos sebelum diaktifkan untuk klien**.

Sisa pemeliharaan (tidak menahan 6.5): enkripsi dump lokal (F5), pin versi image tunnel, dan sinkronisasi compose server dengan repo.

Tabel dan langkah di bawah adalah kondisi 15 Des 2026 dan dipertahankan sebagai catatan.

## Yang Sudah Terverifikasi

| Area | Hasil |
|------|-------|
| Domain utama dan `www` | Melayani HTTPS dengan sertifikat valid (berakhir Maret 2027) |
| Health aplikasi | `status: ok` dan `database: ok` |
| Versi berjalan | Sama dengan baseline d6ed89b |
| Status layanan | Aplikasi dan database healthy; layanan backup dan tunnel berjalan |
| Backup terjadwal | Berjalan harian, retensi 14 hari |
| Pemulihan database | Dump dipulihkan ke PostgreSQL 17 terpisah tanpa error; tabel utama terbaca |
| Mode pembayaran | Sandbox. Kunci diterima API sandbox saat membuat tagihan uji |

## Belum Terverifikasi atau Terblokir

| Area | Status | Catatan |
|------|--------|---------|
| Redirect HTTP ke HTTPS dan HSTS | ❌ | HTTP langsung dijawab tanpa redirect. Keputusan pemilik (lihat F1 di `SECURITY-REVIEW.md`) |
| Pelunasan pembayaran online | ❌ | **Belum ada bukti pelunasan dari Duitku.** Satu invoice uji berstatus PAID, tetapi tercatat sebagai pelunasan manual (`invoice.mark_paid`). Tidak ada catatan `invoice.gateway_paid`. Status ini tidak boleh dianggap bukti pembayaran online. |
| Salinan backup di luar server | ❌ | Belum ada. Keputusan pemilik |
| Arsip berkas (uploads) | ⚠️ | Arsip yang ada masih kosong, karena dibuat sebelum ada berkas. Perintah arsip sudah diperiksa bisa membaca volume berkas. Verifikasi isi arsip pada backup berikutnya |
| Google Analytics 4 | ❌ | Belum ada di kode. Butuh ID pengukuran dan keputusan soal persetujuan cookie |
| Domain alternatif dan subdomain staging/sandbox | ❓ | Belum resolve atau tidak menjawab. Keputusan pemilik |
| Berkas uji di penyimpanan produksi | ❓ | Ada berkas dokumen klien dari akun uji. Pemilik perlu memastikan apakah itu data uji. Bila ya, hapus lewat admin dengan persetujuan. Bila nyata, perlakukan sesuai UU PDP |
| Konfigurasi produksi vs repo | ⚠️ | Berkas compose di server belum sama dengan repo (profil tunnel, token wajib). Sinkronkan saat maintenance |
| Image tunnel | ⚠️ | Belum di-pin ke versi tertentu |

## Langkah Berikutnya

1. Pemilik memutuskan: redirect HTTPS dan HSTS, salinan backup di luar server, GA4, domain alternatif dan subdomain, dan berkas uji di penyimpanan.
2. Setelah backup berikutnya, verifikasi arsip berkas berisi berkas yang ada, lalu uji pemulihan ke volume sementara.
3. Uji pembayaran sandbox sampai invoice lunas **oleh konfirmasi Duitku**, lalu cek catatan `invoice.gateway_paid`. Koreksi status manual pada invoice uji hanya dengan persetujuan pemilik.
4. Pin versi image tunnel, dan sinkronkan compose produksi dengan repo pada maintenance berikutnya.

## Catatan Operasional

- Berkas `.deploy.lock` di folder deploy dibuat saat deploy PR #34 oleh Codex sebagai penanda `flock`, untuk mencegah dua deploy berjalan bersamaan. Berkas penanda bisa tetap ada setelah kunci dilepas. **Jangan dihapus**: keberadaannya bukan tanda proses tertahan.

## Tidak Dilakukan

- Tidak ada deploy, restart, perubahan konfigurasi, perubahan DNS atau CDN, penulisan database, atau penghapusan data.
- Tidak ada pembayaran riil. Tidak memakai akun atau data pengguna nyata.
