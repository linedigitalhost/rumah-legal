# Review Keamanan Defensif · Tahap 6.3 (#35)

- Baseline: `main` d6ed89b. Hasil ini berlaku untuk baseline tersebut; tinjauan delta perubahan setelahnya dilakukan tim.
- Metode: pembacaan kode statis, pemindaian otomatis (route, server action, logging, HTML mentah, SQL mentah), `npm audit --omit=dev`, pemeriksaan header dan TLS baca-saja, dan satu permintaan uji tanpa tanda tangan ke endpoint callback pembayaran (hasil: ditolak, 400).
- Tidak dilakukan: eksploitasi, reproduksi eksploit, probing intrusif, pengujian dengan data pengguna nyata, dan transaksi pembayaran riil.
- Perubahan kode: **tidak ada**. Tidak ditemukan cacat yang terbukti dan aman diperbaiki sempit tanpa keputusan pemilik.

## Ringkasan

| # | Severity (penilaian internal) | Temuan | Status |
|---|-------------------------------|--------|--------|
| F1 | Sedang | Situs melayani HTTP tanpa redirect ke HTTPS dan tanpa HSTS | Keputusan pemilik (pengaturan CDN) |
| F2 | Rendah | Alamat IP klien bisa dipalsukan bila permintaan tidak lewat CDN | Selesai: hanya `cf-connecting-ip` |
| F3 | Info (dikoreksi di T6.7) | Endpoint callback pembayaran tidak punya batas laju per IP | Tidak perlu tindakan; lihat koreksi |
| F4 | Rendah (lihat catatan dependensi) | 3 temuan `npm audit` tingkat high pada paket Prisma CLI | Selesai di T6.7 (override `effect`) |
| F5 | Rendah | Dump backup tidak terenkripsi dan berisi data pribadi | Salinan luar server terenkripsi, izin lokal dibatasi; dump lokal belum terenkripsi |
| F6 | Info | Konten artikel dirender sebagai HTML, sudah disanitasi | Tidak ada tindakan |

### F1 · Sedang · HTTP tanpa HTTPS
- **Selesai (15 Des 2026):** HTTP dialihkan 301 ke HTTPS, dan HSTS aktif 6 bulan dengan `includeSubDomains`. Uraian di bawah adalah kondisi saat temuan ditulis.
- Bukti: permintaan HTTP ke domain utama dijawab 200 langsung, tanpa redirect. Respons HTTPS tidak menyertakan `Strict-Transport-Security`.
- Dampak: kunjungan pertama lewat HTTP bisa dialihkan atau disadap di jaringan yang tidak aman. Sesi login sendiri berjalan lewat HTTPS.
- Saran: aktifkan pengalihan HTTP ke HTTPS, lalu HSTS setelah semua host memakai HTTPS. Ini pengaturan di penyedia CDN, bukan kode.

### F2 · Rendah · Kepercayaan header IP
- **Selesai (pemilik menyetujui):** `clientIp` kini hanya membaca `cf-connecting-ip` (`src/lib/client-ip.ts`, di-re-export dari `rate-limit.ts`). Konfigurasi Better Auth juga hanya memakai `cf-connecting-ip`. Tanpa header itu IP tercatat `unknown`.
- `clientIp` mengambil `cf-connecting-ip`, lalu fallback ke `x-forwarded-for`. Konfigurasi autentikasi juga menerima keduanya.
- Mitigasi: aplikasi hanya dapat dijangkau lewat tunnel, yang selalu menyetel `cf-connecting-ip`. Klien tidak bisa menyuntik header itu.
- Risiko sisa: bila aplikasi suatu hari dapat dijangkau langsung, pembatasan login dan form bisa dilewati dengan header palsu. Saran: di produksi cukup `cf-connecting-ip`. Perubahan ini memengaruhi pencatatan IP di log, jadi perlu persetujuan pemilik.

### F3 · Info · Callback pembayaran tanpa batas laju
- Permintaan tanpa tanda tangan yang benar ditolak sebelum mengubah data. Pengujian sebelumnya juga menolak tanda tangan palsu dan nominal yang diubah (T5.6).
- **Koreksi (T6.7):** versi awal laporan ini menyebut setiap permintaan memicu pembacaan database. Itu keliru. `processDuitkuCallback` memeriksa konfigurasi, skema, kode merchant, dan tanda tangan HMAC lebih dulu; database baru disentuh setelah tanda tangan sah. Permintaan palsu hanya memakai satu perhitungan HMAC.
- Kesimpulan: batas laju tidak diperlukan. Batas laju justru berisiko menahan callback sah dari Duitku. Tidak ada perubahan kode.

### F4 · Dependensi
- Sumber: `npm audit --omit=dev --audit-level=high` (registri advisory). Hasil: 3 temuan high, semuanya pada rantai paket Prisma CLI (`prisma`, `@prisma/config`, `effect`). Tidak ada temuan kritis.
- Penilaian dampak internal: Prisma CLI dipakai saat container start untuk `migrate deploy`. Paket itu tidak dipanggil di jalur permintaan pengguna. Dampak praktis di deployment ini dinilai rendah, tetapi ini penilaian kami, belum diverifikasi dengan eksploitasi, dan tidak mengubah tingkat severity advisory.
- Saran awal: upgrade Prisma. Upgrade mayor perlu persetujuan pemilik.
- **Selesai (T6.7):** tanpa upgrade Prisma. `package.json` menambah `overrides` agar `@prisma/config` memakai `effect` 3.22.6 (versi 3.x yang sudah ditambal; advisory berlaku untuk ≤ 3.22.0). `npm audit` kini 0 temuan. Migrasi, `prisma generate`, build, dan E2E lulus dengan versi ini. Override ini dapat dihapus setelah Prisma sendiri memakai `effect` yang sudah ditambal.

### F5 · Rendah · Backup
- **Sebagian selesai (19 Des 2026):** salinan harian di luar server sudah terenkripsi dan terbukti bisa didekripsi. Izin file lokal sudah dibatasi ke pemilik dan grup. Masih terbuka: enkripsi dump **lokal** di server.
- Dump backup memakai format custom PostgreSQL. Format ini **tidak terenkripsi** (bukan teks biasa, tetapi isinya bisa dibaca dengan `pg_restore`). Isinya mencakup data akun, lead, dan invoice, termasuk hash kata sandi.
- Mode file saat ini terlalu terbuka untuk jenisnya. Akses folder dibatasi izin folder induk, tetapi itu bukan pengaman utama.
- Saran: batasi izin file ke pemilik, simpan salinan di luar server dengan enkripsi, dan catat siapa yang boleh mengakses backup. Perubahan ini dilakukan di server, jadi perlu persetujuan pemilik.

### F6 · Info · Konten HTML
- Artikel disimpan sebagai Tiptap JSON, dirender ke HTML di server, lalu dibersihkan dengan allowlist `sanitize-html`. Dua pemakaian `dangerouslySetInnerHTML` lain (JSON-LD) memakai serializer khusus. Tidak ada temuan.

## Yang Sudah Diperiksa dan Baik

- **Akses file privat:** `/api/files/[id]` dan `/api/invoices/[id]/pdf` mewajibkan sesi. Staf tanpa 2FA ditolak (403). Dokumen order dan bukti transfer difilter berdasarkan pemilik dan peran di server. Klien tidak bisa mengakses dokumen hasil sebelum order Selesai.
- **Gambar publik:** hanya file `PUBLIC` dengan tipe `image/webp` yang bisa diakses tanpa login. Ini disengaja untuk konten.
- **RBAC:** setiap peran dipakai lewat `requireRole`. `DIRECTOR` hanya membaca. Pengelolaan pengguna hanya untuk `SUPER_ADMIN`.
- **2FA:** staf tanpa 2FA dialihkan ke halaman keamanan sebelum bisa memakai dashboard.
- **Akun nonaktif:** sesi baru ditolak untuk akun nonaktif.
- **Pembayaran:** pembuatan transaksi dibatasi per pengguna. Pengecekan status hanya untuk admin dan dibatasi per menit. Pelunasan hanya bila referensi dan nominal cocok. Respons penyedia diperiksa dengan skema ketat dan tidak mengikuti pengalihan.
- **Rahasia:** tidak ditemukan logging yang memuat variabel lingkungan. Kunci hanya ada di berkas lingkungan server, tidak di repo.
- **SQL:** tidak ada query mentah yang dibangun dari string di kode aplikasi.
- **Server action publik:** `cek-status`, `kontak`, dan `auth` memakai rate limit atau validasi zod. Aksi akun memanggil pemeriksaan sesi sebelum bertindak.

## Keputusan untuk Pemilik

1. ~~Aktifkan pengalihan HTTPS dan HSTS di penyedia CDN (F1)~~ — selesai.
2. ~~Setujui atau tolak penyederhanaan sumber IP ke `cf-connecting-ip` (F2)~~ — disetujui dan diterapkan.
3. Putuskan enkripsi dump backup lokal (F5). Izin file dan salinan di luar server sudah selesai.

F3 dan F4 tidak lagi memerlukan keputusan (lihat koreksi dan tindak lanjut T6.7).

## Verifikasi

- Pemindaian otomatis dan pembacaan kode: lihat bagian metode.
- `npm audit`: 3 high (Prisma) saat review; 0 setelah override di T6.7.
- Tidak ada perubahan kode, sehingga tidak ada test baru. Suite yang ada (70 test) tidak diubah.
