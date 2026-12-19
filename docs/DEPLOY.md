# Panduan Deploy ke CasaOS

Arsitektur & alasan: [ADR 0002](adr/0002-hosting-dan-deploy.md) · Domain & tunnel: [DOMAIN.md](DOMAIN.md)

CasaOS **hanya menjalankan** image jadi dari `ghcr.io/linedigitalhost/rumah-legal`. Image dibangun oleh GitHub Actions (task T0.6).

## Isi Stack (`docker-compose.yml`)

| Service | Image | Fungsi |
|---------|-------|--------|
| `app` | `ghcr.io/linedigitalhost/rumah-legal:<tag>` | Next.js. Saat start menjalankan `prisma migrate deploy`, lalu server. User non-root, health check `/api/health` |
| `db` | `postgres:17-alpine` | Database, data di volume `pgdata` |
| `cloudflared` | `cloudflare/cloudflared` | Tunnel ke Cloudflare — tidak ada port router yang dibuka |
| `backup` | `postgres:17-alpine` | Tiap hari jam `BACKUP_HOUR` WITA: dump DB + arsip file ke `BACKUP_DIR`, simpan `BACKUP_KEEP_DAYS` hari |

Volume: `pgdata` (database), `files` (dokumen & foto). Port `app` hanya di `127.0.0.1` server, untuk cek manual.

## Membuat Rilis (Image untuk Produksi)

Workflow `.github/workflows/publish.yml` membangun image **amd64 + arm64** dan mengirimnya ke ghcr.io:

| Pemicu | Tag image | Dipakai untuk |
|--------|-----------|---------------|
| Merge ke `main` | `main`, `sha-<7 karakter>` | Uji / staging |
| Tag git `vX.Y.Z` | `X.Y.Z`, `X.Y`, `latest` | **Produksi** (`APP_TAG=latest` atau versi tertentu) |
| Manual (tab Actions → Publish image → Run workflow) | sesuai branch | Darurat |

Membuat rilis:
```bash
git switch main && git pull
git tag -a v0.1.0 -m "Rilis 0.1.0"
git push origin v0.1.0
```
Pantau di tab **Actions** repo. Setelah hijau, update CasaOS (lihat bagian *Update Versi*).

**Pertama kali saja:** package ghcr baru dibuat **privat**. Pilih salah satu:
- Biarkan privat dan login di CasaOS (langkah 3 di bawah), atau
- Jadikan publik: GitHub → profil/organisasi `linedigitalhost` → **Packages** → `rumah-legal` → **Package settings** → **Change visibility**. Kode tetap privat; hanya image yang bisa ditarik tanpa login.

**Variabel build** (Settings → Secrets and variables → Actions → **Variables**). Nilainya tertanam di image saat build; setelah diubah, buat rilis baru:

| Variabel | Contoh | Bila kosong |
|----------|--------|-------------|
| `NEXT_PUBLIC_SITE_URL` | `https://rumahlegal.com` | `https://rumahlegal.com` |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | `6281234567890` | tombol WhatsApp tidak tampil |
| `NEXT_PUBLIC_CONTACT_PHONE` | `0511-1234567` | tidak tampil di footer |
| `NEXT_PUBLIC_CONTACT_EMAIL` | `halo@rumahlegal.com` | tidak tampil di footer |
| `NEXT_PUBLIC_OFFICE_HOURS` | `Senin–Jumat, 08.00–16.00 WITA` | nilai contoh ini |

## Pemasangan Pertama

1. Di server CasaOS, buat folder, mis. `/DATA/AppData/rumah-legal/`.
2. Salin `docker-compose.yml` dan `.env.production.example` ke folder itu. Ganti nama `.env.production.example` → `.env`, lalu isi:
   - `POSTGRES_PASSWORD` — `openssl rand -base64 24`
   - `BETTER_AUTH_SECRET` — `openssl rand -base64 32`
   - `TUNNEL_TOKEN` — dari Cloudflare Zero Trust (lihat DOMAIN.md langkah 3)
   - `BETTER_AUTH_URL` — alamat publik yang dipakai pengguna (mis. `https://rumahlegal.com`)
   - SMTP — **wajib agar login berfungsi** (tautan aktivasi & setel sandi dikirim lewat email)
3. Bila package ghcr masih **privat**, login sekali di server:
   ```bash
   docker login ghcr.io -u <username-github>
   ```
   Kata sandi = Personal Access Token dengan izin **read:packages** saja.
4. Jalankan:
   ```bash
   docker compose pull
   docker compose up -d
   docker compose ps          # app & db harus "healthy"
   PORT=$(grep -E '^APP_LOCAL_PORT=' .env | cut -d= -f2); PORT=${PORT:-3000}
   curl -s "http://127.0.0.1:${PORT}/api/health"   # harus memuat "status":"ok" dan "database":"ok"
   ```
   Port diambil dari `APP_LOCAL_PORT` di `.env` (bawaan `3000`). Port `3000` di dalam container tidak bisa diakses dari host; pemeriksaan dari host selalu memakai `APP_LOCAL_PORT`.
5. Di Cloudflare Tunnel, pastikan Public Hostname `rumahlegal.com` → `http://app:3000`.
   - **Keamanan rate limit:** Jangan membuka port `app` langsung ke internet; trafik publik wajib lewat `cloudflared` agar header `cf-connecting-ip` yang dipakai untuk pembatasan percobaan login/form tidak dapat dipalsukan oleh klien.

> Bisa juga lewat dashboard CasaOS: **App Store → Custom Install → Import** `docker-compose.yml`, lalu isi variabel yang sama.

## Data Awal (Seed)

Setelah pemasangan pertama, isi kategori layanan (sesuai KBLI akta), contoh paket & syarat dokumen, FAQ, kategori artikel, dan pengaturan:

```bash
docker compose exec -e SEED_SUPER_ADMIN_EMAIL=email-admin@domain.com app node seed.mjs
```

- **Aman diulang**: data yang sudah ada dilewati, sehingga perubahan admin tidak tertimpa.
- Menimpa dengan data bawaan (hati-hati): tambahkan `-e SEED_FORCE_UPDATE=true`.
- `SEED_SUPER_ADMIN_EMAIL` membuat akun SUPER_ADMIN **tanpa sandi**; sandi disetel lewat halaman `/lupa-sandi`, lalu aktifkan verifikasi dua langkah saat pertama masuk.
- Semua harga paket bernilai 0 → tampil **"Hubungi kami"** sampai harga resmi diisi.

## Pembayaran Online (Duitku)

Kunci diisi di `.env` server, **bukan** di build image (image dibangun di GitHub tanpa kunci):

| Variabel | Isi | Catatan |
|----------|-----|---------|
| `DUITKU_MERCHANT_CODE` | Kode proyek merchant (sandbox atau produksi) | Kosong = pembayaran online tersembunyi |
| `DUITKU_API_KEY` | API Key proyek yang sama | Jangan dikirim lewat chat atau commit |
| `DUITKU_IS_PRODUCTION` | `false` (sandbox) atau `true` (produksi) | Bawaan `false`. Ubah ke `true` hanya setelah uji sandbox lolos |

- Callback di merchant portal Duitku harus `https://<domain>/api/webhooks/duitku`.
- Skrip pengisian aman: `setel-duitku.sh` (tidak menampilkan kunci dan mencadangkan `.env` lama).
- **Status 19 Des 2026: dinonaktifkan di produksi** atas keputusan pemilik. Ketiga variabel di atas dijadikan komentar di `.env` server. Untuk mengaktifkan lagi: hapus tanda komentarnya, jalankan `docker compose up -d app`, lalu uji satu pembayaran sampai tercatat `invoice.gateway_paid` sebelum dipakai klien.
- Pastikan proyek di portal sesuai mode: kunci sandbox tidak bisa dipakai di mode produksi, dan sebaliknya.

## Update Versi

```bash
docker compose pull app
docker compose up -d app
```
Migrasi database berjalan otomatis saat container start.

**Rollback:** hanya ke tag atau `sha-<7 karakter>` yang sudah pernah lolos pemeriksaan pasca-deploy **dan** kompatibel dengan skema database saat ini. Ubah `APP_TAG` di `.env` ke nilai itu, lalu `docker compose up -d app`, dan jalankan pemeriksaan setelah deploy. Rollback tidak memulihkan data. Belum diuji di produksi: verifikasi dulu di container uji.
Catatan: rollback **tidak** membatalkan migrasi database. Migrasi yang merusak (hapus kolom) harus direncanakan dalam dua rilis.
Migrasi Tahap 5 bersifat aditif (menambah kolom dan tabel), sehingga rilis Tahap 4 diperkirakan kompatibel dengan skema ini. Itu belum diuji; verifikasi lebih dulu di container uji.
Sampai rilis bertag pertama dibuat, produksi memakai tag `sha-<7 karakter>` dari commit yang sudah diuji (CI hijau dan uji browser).

## Backup & Pemulihan

- File backup ada di `BACKUP_DIR` (`db-*.dump`, `files-*.tar.gz`).
- Salinan di luar server: `backup-gdrive.sh` di folder deploy mengunggah isi `BACKUP_DIR` ke Google Drive setiap hari pukul 03.00 WITA lewat rclone, terenkripsi, dan menyimpannya 30 hari. Hasilnya dicatat di `offsite.log`; baris `GAGAL` berarti unggahan perlu diperiksa.
- Kata sandi enkripsi wajib disimpan pemilik **di luar server**. Tanpa kata sandi itu salinan di Drive tidak bisa dibuka.
- Pemulihan database sudah diuji (15 Des 2026) dengan `pg_restore` ke container PostgreSQL 17 terpisah: dump custom pulih tanpa error dan tabel utama terbaca. Dump format custom **tidak terenkripsi**, jadi perlakukan file backup sebagai data pribadi.

### Langkah 1 — uji ke target terisolasi (wajib dulu)

```bash
docker run -d --name restore-uji -e POSTGRES_USER=rumahlegal -e POSTGRES_PASSWORD=uji -e POSTGRES_DB=rumahlegal postgres:17-alpine
sleep 10   # tunggu PostgreSQL siap
docker exec -i restore-uji pg_restore -U rumahlegal -d rumahlegal --no-owner < backups/db-YYYYMMDD-HHMM.dump
docker exec restore-uji psql -U rumahlegal -d rumahlegal -c 'SELECT count(*) FROM "User";'
docker rm -f restore-uji
```

Bukti berhasil: `pg_restore` tidak menulis error dan `SELECT` menampilkan jumlah baris. Tanpa keduanya, pemulihan dianggap belum berhasil.

### Langkah 2 — produksi (hanya dengan persetujuan pemilik)

```bash
docker compose stop app
docker compose exec -T db pg_restore -U rumahlegal -d rumahlegal --clean --if-exists < backups/db-YYYYMMDD-HHMM.dump
docker compose start app
```
Setelah itu jalankan pemeriksaan setelah deploy.

### Memulihkan file

Uji dulu ke volume sementara, lalu cek isinya:

```bash
docker volume create restore-files-uji
docker run --rm -v restore-files-uji:/data/files -v "$PWD/backups":/b:ro alpine \
  sh -c "cd /data && tar -xzf /b/files-YYYYMMDD-HHMM.tar.gz && find /data/files -type f | wc -l"
docker volume rm restore-files-uji
```
Di produksi, pemulihan file menimpa volume `files` dan hanya dilakukan dengan persetujuan pemilik.

## Menguji Image di Komputer Sendiri

```bash
cp .env.production.example .env   # isi minimal POSTGRES_PASSWORD, BETTER_AUTH_SECRET; TUNNEL_TOKEN boleh asal
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build
PORT=$(grep -E '^APP_LOCAL_PORT=' .env | cut -d= -f2); PORT=${PORT:-3000}
curl -s "http://127.0.0.1:${PORT}/api/health"
docker compose -f docker-compose.yml -f docker-compose.local.yml down -v   # bersihkan
```
Override lokal membangun image dari source dan tidak menjalankan Cloudflare Tunnel.

## Pemeriksaan Setelah Deploy

```bash
docker compose ps                                   # app & db: healthy
PORT=$(grep -E '^APP_LOCAL_PORT=' .env | cut -d= -f2); PORT=${PORT:-3000}
curl -s "http://127.0.0.1:${PORT}/api/health"       # harus memuat "status":"ok" dan "database":"ok"
docker compose logs app | grep -E "Ready|No pending migrations|successfully applied"   # bukti: server siap dan migrasi selesai
```
Catatan: tidak adanya kata `error` di log **bukan** bukti sukses. Yang dicari adalah penanda sukses di atas. Kalau salah satu penanda tidak muncul, anggap deploy belum berhasil.

Lalu cek dari luar: beranda, `/masuk`, dan `/admin` (harus dialihkan ke login). Bila ada migrasi baru, pastikan log menulis `All migrations have been successfully applied`.

## Hal yang Perlu Dipantau

- `docker compose ps` — `app` harus `healthy`.
- Kapasitas disk (volume `files` dan folder backup).
- Log: `docker compose logs -f app`.
- Ukuran image saat ini ± 740 MB (termasuk Prisma CLI untuk migrasi).
