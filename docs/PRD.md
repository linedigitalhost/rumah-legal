# PRD — Website App PT Rumah Legal Indonesia

**Versi:** 1.0 (draft)  ·  **Tanggal:** 14 Desember 2026  ·  **Status:** Menunggu persetujuan

---

## 1. Latar Belakang

PT Rumah Legal Indonesia adalah perseroan terbatas (PMDN) yang baru berdiri berdasarkan:

- Akta Pendirian No. 16 tanggal 04 Desember 2026, Notaris Nalia Mutiara Dini, S.H., M.Kn.
- SK Menteri Hukum No. AHU-0098439.AH.01.01.Tahun 2026 (09 Desember 2026)
- Kedudukan: Jl. Adhyaksa, Komplek Ruko Kayutangi Blok E No. 3, Kel. Sungai Miai, Kec. Banjarmasin Utara, Kota Banjarmasin, Kalimantan Selatan
- Direktur: Seliza Seftana · Komisaris: Etik Try Wardini

**Bidang usaha (KBLI) yang akan menjadi layanan di website:**

| KBLI  | Kegiatan | Nama layanan di website |
|-------|----------|-------------------------|
| 69102 | Konsultasi Hukum | Legal & Perizinan |
| 69202 | Konsultasi Pajak | Konsultasi Pajak |
| 70209 | Konsultasi Manajemen & Bisnis Lainnya | Konsultasi Bisnis |
| 68111 | Pengembangan Bangunan & Lahan Hunian | Properti & Pengembangan |
| 68210 | Intermediasi Real Estat | Jual-Beli / Sewa Properti |

Perusahaan belum punya kehadiran online. Website dibutuhkan untuk membangun kepercayaan (kredibilitas badan hukum), menarik klien, dan merapikan alur kerja layanan.

## 2. Tujuan

1. **Kredibilitas** — tampil sebagai firma legal & konsultan yang resmi dan profesional.
2. **Akuisisi klien** — calon klien bisa paham layanan, lihat harga paket, lalu konsultasi / order.
3. **Operasional** — klien bisa memantau progres pengurusan dokumennya; admin mengelola order, dokumen, dan konten tanpa coding.
4. **Properti** — listing properti yang bisa dicari dan dihubungi.

**Indikator keberhasilan (3 bulan setelah live):**
- ≥ 30 lead masuk per bulan (form + WhatsApp)
- Lighthouse Performance & SEO ≥ 90
- Halaman layanan utama terindeks Google untuk kata kunci lokal ("jasa pendirian PT Banjarmasin", dll.)
- ≥ 80% order aktif dipantau lewat portal klien, bukan tanya manual via WA

## 3. Target Pengguna

| Persona | Kebutuhan |
|---------|-----------|
| **UMKM / calon pengusaha** (Kalsel & nasional) | Pendirian PT/CV, NIB/OSS, izin usaha, merek — harga jelas, proses jelas |
| **Perusahaan existing** | Konsultasi pajak, perubahan akta, kepatuhan, konsultasi manajemen |
| **Individu / keluarga** | Konsultasi hukum, sertifikat tanah, waris, beli/sewa properti |
| **Admin & staf internal** | Kelola order, update status, unggah dokumen hasil, kelola konten |
| **Direksi** | Ringkasan bisnis: jumlah order, pendapatan, lead |

## 4. Ruang Lingkup

### 4.1 Website Publik (Company Profile)

| ID | Fitur | Prioritas |
|----|-------|-----------|
| P-01 | Beranda: hero, ringkasan layanan, keunggulan, alur kerja, testimoni, CTA konsultasi | Must |
| P-02 | Tentang Kami: profil, visi-misi, legalitas (No. SK AHU, NIB setelah terbit), tim | Must |
| P-03 | Halaman Layanan per kategori + detail paket (deskripsi, syarat dokumen, estimasi waktu, harga mulai) | Must |
| P-04 | Kontak: form, tombol WhatsApp, Google Maps kantor Banjarmasin | Must |
| P-05 | Tombol WhatsApp melayang di semua halaman | Must |
| P-06 | Blog / Artikel Hukum & Pajak (SEO) | Should |
| P-07 | Listing Properti: pencarian & filter (lokasi, tipe, harga, jual/sewa), detail + galeri | Should |
| P-08 | FAQ | Should |
| P-09 | Cek Status Order (pakai kode order, tanpa login) | Should |
| P-10 | Dwibahasa ID / EN | Could |
| P-11 | Kalkulator estimasi biaya / pajak sederhana | Could |

### 4.2 Portal Klien

| ID | Fitur | Prioritas |
|----|-------|-----------|
| C-01 | Daftar / masuk (email + OTP atau password; Google login opsional) | Must |
| C-02 | Order layanan: pilih paket → isi formulir data → unggah dokumen persyaratan | Must |
| C-03 | Pelacakan progres order (timeline status: diterima → verifikasi → proses → selesai) | Must |
| C-04 | Unduh dokumen hasil (akta, NIB, SK, dsb.) | Must |
| C-05 | Notifikasi status via email (dan WhatsApp di tahap lanjut) | Should |
| C-06 | Invoice & pembayaran (transfer manual + konfirmasi; payment gateway di tahap lanjut) | Should |
| C-07 | Jadwal konsultasi (booking slot) | Could |

### 4.3 Dashboard Admin

| ID | Fitur | Prioritas |
|----|-------|-----------|
| A-01 | Login staf dengan peran: Super Admin, Admin, Staf, Direksi (read-only) | Must |
| A-02 | Manajemen order: daftar, filter, detail, ubah status, catatan internal, unggah hasil | Must |
| A-03 | Manajemen layanan & paket (CRUD, harga, syarat dokumen) | Must |
| A-04 | Manajemen lead (dari form kontak) | Must |
| A-05 | CMS: artikel, FAQ, testimoni, tim | Should |
| A-06 | Manajemen properti (CRUD + upload foto) | Should |
| A-07 | Ringkasan statistik (order per status, pendapatan, lead per bulan) | Should |
| A-08 | Log aktivitas (siapa ubah apa) | Should |

### 4.4 Di Luar Lingkup (versi ini)

- Aplikasi mobile native (website dibuat responsif/PWA)
- Tanda tangan elektronik tersertifikasi
- Integrasi langsung ke OSS / AHU Online (proses tetap manual oleh staf)
- Akuntansi / pembukuan penuh

## 5. Desain & Identitas Visual

**Tema:** corporate profesional, elegan, terpercaya — nuansa firma hukum premium, tidak ramai.

**Palet warna:**

| Peran | Warna | Hex |
|-------|-------|-----|
| Primer | Navy Gelap | `#0B1F3A` |
| Primer terang | Navy | `#1C3557` |
| Aksen | Emas Klasik | `#B8975A` |
| Aksen terang | Champagne | `#D9C49A` |
| Latar | Ivory | `#F8F5EF` |
| Permukaan | Putih | `#FFFFFF` |
| Teks utama | Charcoal | `#1F2328` |
| Teks sekunder | Abu Slate | `#5B6573` |
| Status sukses / peringatan / bahaya | Hijau / Amber / Merah tua | `#2E7D5B` / `#B7791F` / `#9B2C2C` |

**Tipografi:** heading serif (*Playfair Display* atau *Cormorant Garamond*), isi sans-serif (*Inter*).

**Prinsip:** banyak ruang kosong, garis tipis emas sebagai aksen, foto profesional (kantor, tim, dokumen), ikon garis (line icons), animasi halus saja. Kontras memenuhi WCAG AA. Mobile-first.

**Logo:** perlu disiapkan (belum ada). Usulan: monogram "RL" + ikon atap rumah / pilar, navy & emas.

## 6. Arsitektur Teknis (usulan)

| Lapisan | Pilihan | Alasan |
|---------|---------|--------|
| Framework | **Next.js 15 (App Router) + TypeScript** | SSR/SSG untuk SEO, satu codebase untuk web publik, portal, dan admin |
| Styling | Tailwind CSS + shadcn/ui | Cepat, konsisten, mudah ditema navy-emas |
| Database | PostgreSQL (container di CasaOS) + Prisma ORM | Relasional, cocok untuk order/status |
| Auth | Better Auth (self-hosted) dengan role-based access + 2FA staf — lihat ADR 0003 | Pisah klien vs staf, tanpa layanan pihak ketiga |
| Penyimpanan file | Volume lokal di server lewat abstraksi `StorageDriver` — lihat ADR 0004 | Dokumen klien rahasia, tetap di server sendiri; bisa pindah ke object storage nanti |
| Email | Resend / SMTP | Notifikasi status |
| Hosting | **CasaOS** (server sendiri) — hanya menjalankan container Docker | Image dibangun GitHub Actions → ghcr.io → di-pull CasaOS |
| Akses publik & SSL | Cloudflare Tunnel | Tidak perlu buka port / IP publik di server |
| Repo & kolaborasi | GitHub — dikerjakan Claude Code, Codex, Antigravity | Aturan bersama di `AGENTS.md` |
| Analytics | Google Analytics 4 + Search Console | Lead & SEO |

**Entitas data utama:** `User`, `Role`, `ServiceCategory`, `ServicePackage`, `Order`, `OrderStatusHistory`, `Document`, `Invoice`, `Lead`, `Article`, `Property`, `PropertyImage`, `Testimonial`, `TeamMember`, `ActivityLog`.

## 7. Kebutuhan Non-Fungsional

- **Keamanan:** HTTPS, password hash, rate limit login & form, validasi upload (tipe & ukuran), dokumen klien hanya bisa diakses pemilik dan staf berwenang, audit log.
- **Privasi:** patuh UU No. 27/2022 (PDP) — kebijakan privasi, persetujuan data, data pribadi (NIK, KTP) tidak pernah tampil publik.
- **Performa:** LCP < 2,5 detik di 4G; gambar dioptimasi.
- **SEO:** meta tag, sitemap, schema.org `LegalService` & `LocalBusiness`, URL ramah.
- **Aksesibilitas:** WCAG 2.1 AA.
- **Backup:** database harian.

## 8. Asumsi & Pertanyaan Terbuka

1. Domain yang dipakai? (mis. `rumahlegal.co.id` — `.co.id` butuh dokumen PT, sudah tersedia)
2. Daftar paket & harga layanan — perlu dari tim.
3. Nomor WhatsApp, email resmi, jam operasional.
4. Logo & foto tim/kantor — ada atau perlu dibuat?
5. Pembayaran: cukup transfer manual dulu, atau langsung payment gateway (Midtrans/Xendit)?
6. ~~Hosting~~ → diputuskan: CasaOS (container saja). Perlu dicek: spesifikasi server (RAM/CPU/disk) dan apakah sudah ada Cloudflare.
7. Apakah fitur properti dibutuhkan sejak awal atau menyusul?
