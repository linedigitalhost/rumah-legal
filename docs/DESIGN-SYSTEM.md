# Design System — Rumah Legal Indonesia

Kesan yang dituju: **firma hukum premium yang tenang dan terpercaya**. Elegan, banyak ruang kosong, tidak ramai.
Token ada di [src/styles/theme.css](../src/styles/theme.css). Pratinjau visual: [design/preview.html](design/preview.html) (buka di browser).

## 1. Warna

### Palet utama

| Token | Hex | Peran |
|-------|-----|-------|
| `navy-900` | `#0B1F3A` | Warna merek utama: header gelap, footer, tombol primer, judul |
| `navy-700` | `#1C3557` | Hover tombol primer, kartu di atas navy |
| `navy-600` | `#2A4A73` | Tautan, info |
| `gold-500` | `#B8975A` | Garis aksen, ikon, tombol di atas latar navy, ring fokus |
| `gold-300` | `#D9C49A` | Teks/aksen emas **di atas navy** |
| `gold-700` | `#86672F` | Teks emas **di latar putih/ivory** (eyebrow, angka) |
| `gold-800` | `#735727` | Teks emas di latar `sand` |
| `ivory` | `#F8F5EF` | Latar halaman |
| `sand` | `#EFEAE0` | Latar seksi selang-seling |
| `charcoal` | `#1F2328` | Teks utama |
| `slate` | `#5B6573` | Teks sekunder |
| `line` | `#E2DCD0` | Border, pemisah |

Skala lengkap `navy-50…950` dan `gold-50…900` tersedia sebagai utilitas Tailwind.

### Status

| Token | Hex | Pakai untuk |
|-------|-----|-------------|
| `success` / `success-text` / `success-soft` | `#2E7D5B` / `#256B4D` / `#E6F2EC` | Selesai, lunas — teks pakai `success-text` |
| `warning` / `warning-text` / `warning-soft` | `#B7791F` / `#8A5A12` / `#FBF1E1` | Perlu revisi, menunggu |
| `danger` / `danger-soft` | `#9B2C2C` / `#F8E8E8` | Ditolak, error |

### Kontras (WCAG 2.1 AA, sudah diukur)

| Kombinasi | Rasio | Boleh untuk |
|-----------|-------|-------------|
| charcoal di ivory | 14,5 | Semua teks |
| slate di ivory / putih / sand | 5,4 / 5,9 / 4,9 | Teks sekunder |
| ivory di navy-900 | 15,2 | Semua teks |
| gold-300 di navy-900 | 9,7 | Semua teks |
| gold-500 di navy-900 | 6,0 | Semua teks, tombol emas |
| gold-700 di putih / ivory | 5,3 / 4,8 | Teks |
| gold-800 di sand | ≥ 4,5 | Teks |
| warning-text di putih | 5,9 | Teks |
| Semua badge status (teks di latar `*-soft`) | ≥ 5,2 | Teks |
| **gold-500 di ivory** | **2,5 ✗** | **Hanya garis/ikon dekoratif — jangan untuk teks** |
| **warning di putih** | **3,6 ✗** | **Hanya isian/ikon — teks pakai `warning-text`** |

## 2. Tipografi

- **Judul:** Playfair Display (serif), berat 600. Dimuat dengan `next/font/google` → variabel `--font-playfair`.
- **Isi & UI:** Inter, berat 400/500/600 → `--font-inter`.
- Angka di tabel admin: Inter dengan `tabular-nums`.

| Elemen | Ukuran (mobile → desktop) | Font |
|--------|---------------------------|------|
| H1 hero | 2.25rem → 3.75rem | Serif 600 |
| H2 seksi | 1.875rem → 2.5rem | Serif 600 |
| H3 kartu | 1.25rem → 1.5rem | Serif 600 |
| Eyebrow | 0.75rem, huruf kapital, spasi 0.18em | Sans 600, `gold-700` |
| Isi | 1rem, line-height 1.65 | Sans 400 |
| Kecil | 0.875rem | Sans 400, `slate` |

Panjang baris isi maksimal ± 70 karakter (`max-w-prose`).

## 3. Tata Letak

- Lebar konten maksimal 72rem (`container-page`).
- Jarak antar seksi besar: `section` (4–7rem).
- Seksi selang-seling: `ivory` → `sand` → `ivory`; satu seksi navy gelap per halaman (CTA atau keunggulan) sebagai penekanan.
- Grid layanan: 1 kolom (mobile), 2 (tablet), 3 (desktop).

## 4. Komponen

| Komponen | Gaya |
|----------|------|
| **Tombol primer** | Latar `navy-900`, teks ivory, hover `navy-700`, radius `md`, tinggi 44px |
| **Tombol emas** | Di atas latar navy: latar `gold-500`, teks `navy-900`, hover `gold-400` |
| **Tombol sekunder** | Border `navy-900` 1px, teks navy, hover latar `navy-50` |
| **Tautan** | `navy-600`, garis bawah tipis saat hover |
| **Kartu layanan** | Putih, border `line`, `shadow-card`, garis emas 2px di atas saat hover, judul serif |
| **Input** | Putih, border `line`, fokus ring `gold-500`, label di atas (bukan placeholder saja) |
| **Badge status order** | Latar `*-soft` + teks warna status; navy-50/navy-700 untuk status netral |
| **Navbar** | Ivory transparan → putih dengan bayangan tipis saat scroll; CTA "Konsultasi" tombol primer |
| **Footer** | `navy-900`, teks `navy-200`, judul kolom `gold-300`, nomor SK AHU tercantum |
| **Sidebar admin** | `navy-900`, item aktif dengan garis kiri `gold-500` |
| **Tombol WhatsApp melayang** | Lingkaran 56px, warna navy dengan ikon putih (bukan hijau WA) agar tetap selaras; label "Chat WhatsApp" untuk pembaca layar |

### Badge status order

| Status | Label | Warna |
|--------|-------|-------|
| DRAFT | Draf | navy-50 / navy-700 |
| SUBMITTED | Diajukan | navy-50 / navy-700 |
| VERIFYING | Diverifikasi | navy-100 / navy-800 |
| NEEDS_REVISION | Perlu Perbaikan | warning-soft / warning-text |
| IN_PROGRESS | Diproses | gold-100 / gold-800 |
| COMPLETED | Selesai | success-soft / success-text |
| REJECTED | Ditolak | danger-soft / danger |
| CANCELLED | Dibatalkan | sand / slate |

## 5. Ikon, Gambar, Gerak

- Ikon: **lucide-react**, garis 1.5px, ukuran 20–24px. Tanpa ikon berwarna-warni.
- Foto: kantor, tim, dokumen, tangan menandatangani — nada hangat, tidak berlebihan. Hindari foto stok "jabat tangan" generik.
- Ornamen: garis emas tipis (`gold-rule`), tanpa gradasi mencolok, tanpa pola ramai.
- Gerak: fade + geser 8–12px, durasi 300–500ms, `ease-elegant`. Hormati `prefers-reduced-motion`.

## 6. Logo (sementara)

Belum ada logo resmi. Sementara gunakan **wordmark**: "RUMAH LEGAL" Playfair Display 600 navy, di bawahnya "INDONESIA" Inter 600 spasi lebar warna `gold-700`, dengan garis emas tipis di antaranya. Ganti saat logo resmi tersedia.

## 7. Aturan untuk Agent

1. Pakai token (`bg-navy-900`, `text-gold-700`, `bg-primary`), **jangan** hex langsung di komponen.
2. Jangan menambah warna baru. Butuh warna lain → usulkan di PR untuk task design system.
3. Teks emas di latar terang **selalu** `gold-700` / `gold-800`, tidak pernah `gold-500`.
4. Satu tombol primer per area pandang; lainnya sekunder.
5. Dark mode tidak termasuk versi 1.
