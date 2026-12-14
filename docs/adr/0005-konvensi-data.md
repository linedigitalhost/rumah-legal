# ADR 0005 — Konvensi Data

**Status:** Diterima · **Tanggal:** 2026-12-14

## Keputusan

| Hal | Aturan |
|-----|--------|
| ID | `String @id @default(cuid())` untuk semua tabel |
| Nama tabel | Model PascalCase tunggal (`Order`); kolom camelCase |
| Waktu | Kolom `createdAt` / `updatedAt` di setiap tabel. Disimpan **UTC**, ditampilkan **WITA (Asia/Makassar)** — kantor di Banjarmasin |
| Uang | Rupiah bulat tanpa desimal. `Int` untuk harga layanan & invoice (maks ± Rp2,1 miliar). `BigInt` untuk harga properti. Format tampilan `Rp1.250.000` |
| Kode order | `RLI-YYMM-XXXXXXXX`, mis. `RLI-2612-7KQ3MX9P` (8 karakter acak, tanpa I/O/0/1). Ini yang dilihat klien dan dipakai di `/cek-status`. Bukan nomor urut, karena kode saja sudah cukup untuk melihat status order (diubah saat audit Tahap 3) |
| Nomor invoice | `INV/RLI/YYYY/MM/NNNN` |
| Slug | huruf kecil, tanda hubung, unik per tabel |
| Hapus data | Konten (artikel, properti, layanan) memakai `isPublished`/`isActive`, bukan hapus. Order dan dokumen **tidak pernah** dihapus permanen oleh pengguna; hanya diarsipkan |
| Snapshot harga | `Order` menyimpan nama & harga paket saat order dibuat, agar perubahan harga tidak mengubah order lama |
| Data formulir order | Field dinamis per paket disimpan sebagai `Json` di `Order.formData`, divalidasi zod sesuai definisi paket |
| Data pribadi | NIK/KTP hanya ada di dokumen yang diunggah atau `formData`; tidak pernah di kolom yang tampil di halaman publik atau log |
| Enum | Nilai dalam bahasa Inggris UPPER_SNAKE (`IN_PROGRESS`); label Bahasa Indonesia ada di `src/lib/labels.ts` |

## Konsekuensi
- `BigInt` harus diubah ke string sebelum dikirim ke client (JSON tidak mendukung BigInt) — helper di `src/lib/money.ts`.
- Kode order acak dijaga kolom unik. Tabel penghitung (`Counter`) disediakan untuk nomor yang memang berurutan, seperti invoice.
