# Review Keamanan Defensif · Tahap 6.3 (#35)

- Baseline: `main` d6ed89b (PR #34, CI hijau, situs sehat).
- Metode: pembacaan kode statis, pemindaian otomatis (route, server action, log, HTML mentah, SQL mentah), `npm audit --omit=dev`, pemeriksaan header HTTP dan TLS secara baca-saja, dan satu permintaan uji tanpa tanda tangan ke endpoint callback Duitku (hasil: 400, ditolak).
- Tidak dilakukan: eksploit, probing intrusif, pengujian dengan akun atau data klien nyata, dan pembayaran riil.
- Perubahan kode: **tidak ada**. Tidak ditemukan cacat yang terbukti dan aman diperbaiki sempit tanpa keputusan pemilik.

## Ringkasan

| # | Severity | Temuan | Lokasi | Status |
|---|----------|--------|--------|--------|
| F1 | Sedang | Situs melayani HTTP tanpa redirect ke HTTPS, dan tidak ada HSTS | Pengaturan Cloudflare (di luar repo) | Keputusan pemilik |
| F2 | Rendah | Alamat IP klien bisa dipalsukan bila permintaan sampai ke app tanpa Cloudflare | `src/server/rate-limit.ts:39` (`clientIp`), `src/server/auth/index.ts` (`ipAddressHeaders`) | Mitigasi ada, perbaikan opsional |
| F3 | Rendah | Endpoint callback Duitku tidak punya batas laju per IP | `src/app/api/webhooks/duitku/route.ts` | Disarankan |
| F4 | Rendah | `npm audit`: 3 temuan high di Prisma CLI, ikut ada di image produksi | `package.json` (prisma) | Diketahui sejak T5 |
| F5 | Rendah | Dump backup berisi data pribadi dalam bentuk teks biasa, mode 644 | `/DATA/AppData/rumah-legal/backups/` | Keputusan pemilik |
| F6 | Info | Konten artikel dirender lewat `dangerouslySetInnerHTML`, sudah disanitasi | `src/lib/article-content.ts`, `artikel/[slug]/page.tsx` | Aman |

### F1 · Sedang · HTTP tanpa HTTPS
- Bukti: `curl http://rumahlegal.com/` mengembalikan `200` langsung, tanpa redirect. `https://rumahlegal.com` tidak mengirim `Strict-Transport-Security`.
- Dampak: kunjungan awal lewat HTTP bisa disadap atau dialihkan di jaringan yang tidak aman. Sesi login sendiri lewat HTTPS, tetapi klien pertama kali bisa terpapar.
- Saran: di Cloudflare, aktifkan **Always Use HTTPS**, lalu **HSTS** setelah yakin semua subdomain HTTPS. Ini pengaturan dashboard, bukan kode. Tidak saya ubah.

### F2 · Rendah · Kepercayaan header IP
- `clientIp` memakai `cf-connecting-ip`, lalu fallback ke `x-forwarded-for`. Better Auth juga menerima keduanya.
- Mitigasi: port app hanya terikat ke `127.0.0.1`, dan trafik publik hanya lewat tunnel yang selalu menyetel `cf-connecting-ip`. Dengan begitu, klien tidak bisa menyuntik header itu.
- Risiko sisa: bila suatu hari port app dibuka langsung, pembatasan login dan form bisa dilewati dengan header palsu. Saran: di produksi cukup `cf-connecting-ip`. Perubahan ini memengaruhi pencatatan IP di log, jadi perlu persetujuan pemilik.

### F3 · Rendah · Callback Duitku tanpa batas laju
- Permintaan tanpa tanda tangan yang benar ditolak sebelum mengubah data (diverifikasi: `merchantCode=uji` → 400 "Payload notifikasi tidak valid", dan callback dengan tanda tangan palsu → 403 menurut pengujian T5.6).
- Risiko: setiap permintaan tetap memicu pembacaan dan validasi. Tidak ada perubahan status tanpa tanda tangan.
- Saran: batas laju per IP (mis. 60/menit) agar lalu lintas berlebih tidak membebani database. Belum saya tambahkan karena perlu keputusan ambang batas, dan callback Duitku datang dari alamat yang terdaftar.

### F4 · Rendah · Dependensi
- `npm audit --omit=dev --audit-level=high`: 3 high, semuanya rantai `prisma` (`@prisma/config`, `effect`). Tidak ada temuan kritis.
- Image produksi memakai Prisma CLI untuk `migrate deploy` saat start, jadi tidak bisa dibuang begitu saja.
- Saran: upgrade Prisma ke versi yang memperbaiki rantai ini, lalu uji migrasi di database uji. Perlu persetujuan pemilik karena ini upgrade mayor.

### F5 · Rendah · Backup
- Dump (`db-*.dump`) berisi email pengguna, data lead, invoice, dan hash sandi, dalam teks biasa. Mode file `644`. Folder induknya `drwxr-x---` (aditya), jadi pengguna lain tidak bisa masuk. Pengamanan utama ada di izin folder.
- Saran: ubah mode file dump ke `600`, enkripsi salinan di luar server, dan catat siapa yang boleh mengakses. Perubahan ini di server produksi, jadi belum dilakukan.

### F6 · Info · Konten HTML
- Artikel disimpan sebagai Tiptap JSON dan dirender lewat `renderTiptapNodesHtml` lalu allowlist `sanitize-html` (`src/lib/article-content.ts`). Dua pemakaian `dangerouslySetInnerHTML` lain (JSON-LD) memakai `serializeJsonLd`. Tidak ada temuan.

## Yang Sudah Baik (diperiksa)

- **Akses file privat:** `/api/files/[id]` dan `/api/invoices/[id]/pdf` mewajibkan sesi. Staf tanpa 2FA ditolak (403). Dokumen order dan bukti transfer difilter berdasarkan pemilik/peran di server (`getDownloadableFile`, `getInvoiceForPdfDownload`). Klien tidak bisa mengakses dokumen `RESULT` sebelum order Selesai.
- **Gambar publik:** hanya file `visibility: PUBLIC` dan `image/webp` yang bisa diakses tanpa login (sengaja, untuk konten).
- **RBAC:** setiap konstanta peran (`ORDER_VIEWERS`, `INVOICE_MANAGERS`, `USER_MANAGERS`, dst.) dipakai lewat `requireRole`. `DIRECTOR` hanya baca. Pengguna dan peran hanya `SUPER_ADMIN`.
- **2FA:** `requireRole` mengalihkan staf tanpa 2FA ke `/akun/keamanan?wajib=1`.
- **Akun nonaktif:** sesi baru ditolak untuk akun `isActive: false` (`src/server/auth/index.ts`).
- **Pembayaran:** pembuatan transaksi dibatasi 10 per 15 menit per pengguna. Pengecekan status hanya untuk admin, dibatasi 10 per menit, dan pelunasan hanya dengan referensi dan nominal yang cocok. Respons Duitku memakai skema ketat dan `redirect: "error"`.
- **Rahasia:** tidak ditemukan `console.log` yang memuat `process.env`. Kunci hanya di `.env` (mode 600) dan tidak ada di repo.
- **SQL:** tidak ada `$queryRawUnsafe`/`$executeRawUnsafe` di kode aplikasi (hanya di file generate Prisma). Query mentah memakai tagged template.
- **Server action publik** (`cek-status`, `kontak`, `auth`) memakai rate limit atau validasi zod. `akun/actions.ts` memanggil `getCurrentUser` sebelum bertindak.

## Sisa Risiko dan Keputusan Pemilik

1. Aktifkan Always Use HTTPS dan HSTS di Cloudflare (F1).
2. Setujui atau tolak perubahan `clientIp` ke `cf-connecting-ip` saja (F2).
3. Setujui batas laju untuk callback Duitku dan ambang batasnya (F3).
4. Jadwalkan upgrade Prisma (F4).
5. Ubah izin dump backup dan tentukan kebijakan salinan di luar server (F5).

## Verifikasi

- Pemindaian otomatis dan pembacaan kode: lihat bagian di atas.
- `npm audit`: 3 high (Prisma), tidak berubah.
- Tidak ada perubahan kode, jadi tidak ada test baru. Test yang ada (70) tidak diubah.
