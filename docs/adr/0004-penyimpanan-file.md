# ADR 0004 — Penyimpanan File

**Status:** Diterima · **Tanggal:** 2026-12-14 · Menggantikan rencana MinIO di PRD versi awal.

## Konteks
Aplikasi menyimpan dokumen persyaratan dan dokumen hasil klien (rahasia), serta foto properti dan gambar artikel (publik).
Volume awal kecil (perkiraan < 20 GB di tahun pertama). Server hanya satu (CasaOS).

Rencana awal memakai MinIO. Sejak 2025 distribusi edisi komunitas MinIO berubah (fitur konsol dikurangi dan rilis image siap pakai tidak lagi dapat diandalkan), sehingga menambah risiko perawatan untuk kebutuhan yang sebenarnya sederhana.

## Keputusan
1. Simpan file di **volume Docker** yang di-mount ke `/data/files` di container `app`.
2. Semua akses file lewat **interface `StorageDriver`** (`put`, `getStream`, `delete`, `exists`) di `src/server/storage`. Implementasi awal: `LocalStorageDriver`. Nanti bisa ditambah `S3StorageDriver` (Cloudflare R2, Garage, dsb.) tanpa mengubah kode pemakai.
3. Struktur penyimpanan: `/data/files/<visibility>/<yyyy>/<mm>/<cuid>.<ext>` — nama asli file hanya disimpan di database.
4. **File privat** (dokumen order) hanya bisa diunduh lewat `/api/files/[id]`, yang memeriksa sesi + hak akses, lalu men-stream file dengan `Content-Disposition: attachment`.
5. **File publik** (foto properti, gambar artikel) disajikan lewat `/api/files/[id]` juga, dengan cache panjang; tanpa pengecekan sesi.
6. Validasi saat unggah: whitelist MIME + cek *magic bytes*, maksimum 10 MB per file (dapat diatur), gambar publik dikonversi ke WebP.
7. Backup folder file ikut dalam job backup harian (ADR 0002).

## Alasan
- Paling sederhana untuk satu server, tanpa layanan tambahan yang harus dirawat.
- Abstraksi menjaga jalan keluar ke object storage bila kebutuhan bertambah.

## Konsekuensi
- Aplikasi tidak bisa dijalankan sebagai beberapa replika tanpa pindah ke object storage — dapat diterima untuk skala ini.
- Disk server harus dipantau.
