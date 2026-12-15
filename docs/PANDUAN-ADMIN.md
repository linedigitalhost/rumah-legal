# Panduan Admin Rumah Legal

Untuk tim internal PT Rumah Legal Indonesia yang mengelola dashboard di `/admin`. Panduan deploy dan pemulihan ada di [DEPLOY.md](DEPLOY.md).

## 1. Masuk dan Keamanan Akun

- Masuk di `/masuk`. Akun staf (`STAFF`, `ADMIN`, `DIRECTOR`, `SUPER_ADMIN`) **wajib** mengaktifkan verifikasi dua langkah di `/akun/keamanan` sebelum bisa membuka dashboard atau mengunduh dokumen.
- Jangan membagikan akun. Tiap orang memakai akunnya sendiri agar setiap perubahan tercatat di **Log Aktivitas**.
- Lupa sandi: pakai `/lupa-sandi`. Tautan dikirim lewat email.
- Bila ada akun yang sudah tidak dipakai, nonaktifkan di **Pengguna** (hanya `SUPER_ADMIN`).

## 2. Peran dan Hak Akses

| Peran | Yang bisa dilakukan |
|-------|---------------------|
| `SUPER_ADMIN` | Semua menu, termasuk mengelola pengguna dan peran |
| `ADMIN` | Layanan, konten, properti, pembayaran, invoice, booking, order, lead, statistik |
| `STAFF` | Melihat dan memproses order, mencatat lead, menulis catatan order |
| `DIRECTOR` | Hanya membaca: order, invoice, pembayaran, booking, statistik, dan log |
| `CLIENT` | Portal klien: order sendiri, invoice sendiri, dan booking sendiri |

Aturan penting:
- Dokumen hasil dan bukti transfer hanya bisa dilihat oleh peran yang berhak. Klien hanya melihat dokumennya sendiri.
- Dokumen hasil baru bisa diunduh klien setelah order berstatus **Selesai**.

## 3. Ringkasan Menu

| Menu | Fungsi |
|------|--------|
| **Ringkasan** | Angka cepat: order baru, perlu verifikasi, dan pekerjaan yang perlu perhatian |
| **Order** | Daftar order klien, penugasan penanggung jawab, status, dokumen, dan invoice |
| **Pembayaran** | Rekening tujuan transfer, bukti transfer yang menunggu verifikasi, dan invoice terbaru |
| **Booking** | Membuka slot konsultasi atau survei properti, dan melihat pemesanan |
| **Lead** | Calon klien dari form kontak, status tindak lanjut, dan catatan |
| **Statistik** | Order per status, pendapatan per bulan, dan lead per bulan (baca saja) |
| **Layanan** | Kategori layanan, paket, harga, dan syarat dokumen |
| **Konten** | Artikel, kategori artikel, FAQ, tim, dan testimoni |
| **Properti** | Daftar properti dan fotonya |
| **Pengguna** | Akun staf dan klien (`SUPER_ADMIN`) |
| **Log Aktivitas** | Jejak perubahan dan tindakan penting (`ADMIN`, `SUPER_ADMIN`, `DIRECTOR`) |

## 4. Alur Order dan Invoice

1. **Order baru** muncul di status *Diajukan*. Tugaskan penanggung jawab dari halaman detail order.
2. Verifikasi dokumen klien. Bila perlu perbaikan, ubah status ke **Perlu Perbaikan** dan isi catatan. Catatan ini terlihat oleh klien.
3. Setelah dokumen lengkap, ubah status ke **Diproses**. Unggah dokumen hasil saat status ini.
4. Setelah dokumen hasil siap, ubah status ke **Selesai**. Klien bisa mengunduhnya.

Catatan:
- Order **Draf**, **Ditolak**, dan **Dibatalkan** tidak bisa ditagih.
- Ubah status hanya lewat tombol di halaman order. Jangan mengubah data langsung di database.

### Menerbitkan invoice

1. Di halaman detail order, pilih **Buat Invoice Baru**.
2. Nominal awal diambil dari harga paket. Anda boleh mengubahnya sebelum diterbitkan. Nominal harus lebih dari nol.
3. Klik **Buat & Terbitkan** (atau **Simpan Draf** bila belum siap diterbitkan). Nomor invoice dibuat otomatis dengan format `INV/RLI/TAHUN/BULAN/NNNN`.
4. Invoice yang sudah terbit tidak dihapus. Bila salah, pilih **Batalkan (Void)** lalu buat invoice baru.
5. Saat invoice diterbitkan, klien mendapat email. Anda bisa mengunduh PDF-nya lewat **Unduh PDF**.

Invoice tanpa PPN karena status PKP belum aktif. Ubah aturan ini hanya setelah keputusan pemilik.

## 5. Pembayaran

### Transfer bank

1. Isi rekening tujuan di **Pembayaran → Rekening Tujuan Transfer**. Hanya rekening yang aktif yang tampil ke klien.
2. Saat klien mengunggah bukti, status invoice menjadi *Menunggu Verifikasi*. Buka buktinya dan periksa nominal, tanggal, serta nomor invoice.
3. Klik **Lihat Bukti Transfer** untuk membukanya. Bila sudah sesuai, klik **Tandai Lunas**. Bila tidak, klik **Tolak Bukti**, isi alasan, lalu **Kirim Penolakan Bukti**. Klien bisa mengunggah ulang.

### Pembayaran online (Duitku)

- Klien membayar lewat tombol **Bayar Online**. Status lunas hanya diubah oleh konfirmasi dari Duitku, bukan dari halaman yang dibuka klien.
- Bila klien sudah membayar tetapi invoice belum berubah, buka detail invoice lalu pilih **Cek status Duitku**. Tombol ini hanya mengubah invoice bila Duitku mengonfirmasi lunas dengan nominal dan referensi yang cocok.
- Bila Duitku menerima dua pembayaran untuk satu invoice, sistem mencatat peringatan di log dan mengirim email ke admin. Tindak lanjuti pengembalian dananya secara manual lewat Duitku.

## 6. Booking

- Admin membuka slot di **Booking**. Satu slot hanya bisa dipesan satu klien.
- Klien bisa membatalkan booking miliknya sendiri sebelum jadwal dimulai.
- Waktu selalu ditampilkan dalam WITA.

## 7. Lead

- Lead masuk dari form kontak. Setiap lead punya status dan catatan tindak lanjut.
- Jangan memasukkan data pribadi yang tidak perlu ke catatan.

## 8. Konten dan Properti

- **Artikel:** tulis sebagai draf, lalu terbitkan setelah dibaca ulang. Artikel yang masih bertanda `[Perlu verifikasi ...]` tidak bisa diterbitkan.
- **Gambar:** unggah dalam format yang diminta. Sistem mengubahnya ke WebP dan membuat versi kecil.
- **Properti:** data pribadi seperti NIK, alamat rumah pemilik, atau dokumen kepemilikan **tidak boleh** dimasukkan ke halaman publik.

## 9. Hal yang Tidak Boleh Dilakukan

- Membagikan kata sandi atau kode verifikasi dua langkah.
- Mengunggah dokumen asli klien ke konten publik.
- Menandai invoice lunas tanpa bukti pembayaran atau konfirmasi Duitku.
- Menghapus data order atau invoice. Gunakan **Batalkan (Void)** untuk invoice, dan **Batalkan Booking** untuk jadwal, sebagai gantinya.

## 10. Bila Ada Masalah

| Gejala | Yang dilakukan |
|--------|----------------|
| Tidak bisa masuk ke dashboard | Pastikan verifikasi dua langkah sudah aktif. Hubungi `SUPER_ADMIN` bila akun terkunci. |
| Klien bilang pembayaran online gagal | Cek status Duitku dari detail invoice. Bila tetap gagal, minta klien memakai transfer bank. |
| Email tidak terkirim | Lapor ke `SUPER_ADMIN`. Pemeriksaan SMTP dilakukan di server. |
| Situs tidak bisa dibuka | Lapor ke `SUPER_ADMIN` segera. Jangan mencoba memulai ulang server sendiri. |
