// Data situs terpusat: identitas perusahaan, kontak, dan menu.
// Sumber identitas: Akta No. 16 (04-12-2026) & SK AHU-0098439.AH.01.01.Tahun 2026.
// Kontak diambil dari env agar bisa diganti tanpa ubah kode. Nanti (Tahap 2) dapat
// dipindah ke tabel `Setting` supaya admin bisa mengubah lewat dashboard.

export const company = {
  name: "PT Rumah Legal Indonesia",
  shortName: "Rumah Legal",
  tagline: "Konsultan Hukum · Pajak · Bisnis · Properti",
  legal: {
    skAhu: "AHU-0098439.AH.01.01.Tahun 2026",
    deedNumber: "16",
    deedDate: "4 Desember 2026",
    skAhuDate: "9 Desember 2026",
    /** Nomor Induk Berusaha — isi setelah terbit di OSS. null = tampil "dalam proses". */
    nib: null as string | null,
  },
  /** Bidang usaha sesuai Pasal 3 akta pendirian (nama mengikuti docs/PRD.md §1). */
  businessFields: [
    { kbli: "69102", name: "Konsultasi Hukum", service: "Legal & Perizinan" },
    { kbli: "69202", name: "Konsultasi Pajak", service: "Konsultasi Pajak" },
    {
      kbli: "70209",
      name: "Konsultasi Manajemen & Bisnis Lainnya",
      service: "Konsultasi Bisnis",
    },
    {
      kbli: "68111",
      name: "Pengembangan Bangunan & Lahan Hunian",
      service: "Properti & Pengembangan",
    },
    {
      kbli: "68210",
      name: "Intermediasi Real Estat",
      service: "Jual-Beli / Sewa Properti",
    },
  ],
  address: {
    street: "Jl. Adhyaksa, Komplek Ruko Kayutangi Blok E No. 3",
    district: "Sungai Miai, Banjarmasin Utara",
    city: "Kota Banjarmasin",
    province: "Kalimantan Selatan",
  },
  hours: process.env.NEXT_PUBLIC_OFFICE_HOURS || "Senin–Jumat, 08.00–16.00 WITA",
} as const;

export const contact = {
  /** Format internasional tanpa "+" atau spasi, mis. 6281234567890. Kosong = tombol WA disembunyikan. */
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "",
  phone: process.env.NEXT_PUBLIC_CONTACT_PHONE ?? "",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
};

export function whatsappUrl(
  message = "Halo Rumah Legal Indonesia, saya ingin berkonsultasi.",
): string | null {
  if (!contact.whatsapp) return null;
  return `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(message)}`;
}

export type NavItem = { href: string; label: string };

export const mainNav: NavItem[] = [
  { href: "/", label: "Beranda" },
  { href: "/layanan", label: "Layanan" },
  { href: "/properti", label: "Properti" },
  { href: "/artikel", label: "Artikel" },
  { href: "/tentang", label: "Tentang Kami" },
  { href: "/kontak", label: "Kontak" },
];

// Kategori layanan sesuai KBLI di akta pendirian (slug final ditetapkan di seed T0.8)
export const serviceNav: NavItem[] = [
  { href: "/layanan/legal-perizinan", label: "Legal & Perizinan" },
  { href: "/layanan/konsultasi-pajak", label: "Konsultasi Pajak" },
  { href: "/layanan/konsultasi-bisnis", label: "Konsultasi Bisnis" },
  { href: "/layanan/properti", label: "Properti & Pengembangan" },
];

export const legalNav: NavItem[] = [
  { href: "/kebijakan-privasi", label: "Kebijakan Privasi" },
  { href: "/syarat-ketentuan", label: "Syarat & Ketentuan" },
];

/** Menu dianggap aktif bila path sama, atau path berada di bawahnya (kecuali beranda). */
export function isActivePath(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
