// Data awal (seed) — PT Rumah Legal Indonesia.
// Kategori mengikuti KBLI di Akta Pendirian No. 16 (Pasal 3).
//
// HARGA: semua `priceFrom = 0` → tampil "Hubungi kami" (src/lib/money.ts).
// Harga resmi belum diberikan pemilik; ganti lewat dashboard admin (Tahap 2) atau ubah di sini.
// Jangan mengisi harga karangan — data ini bisa tampil di website publik.

export type FormFieldDef = {
  name: string;
  label: string;
  type: "text" | "textarea" | "number" | "select" | "date";
  required?: boolean;
  options?: string[];
  help?: string;
};

export type RequirementSeed = {
  label: string;
  description?: string;
  isRequired?: boolean;
  maxFiles?: number;
};

export type PackageSeed = {
  slug: string;
  name: string;
  summary: string;
  description?: string;
  priceFrom?: number;
  priceNote?: string;
  estimatedDays?: string;
  isFeatured?: boolean;
  formSchema?: FormFieldDef[];
  requirements: RequirementSeed[];
};

export type CategorySeed = {
  slug: string;
  name: string;
  kbli: string;
  summary: string;
  description: string;
  icon: string;
  packages: PackageSeed[];
};

export const PRICE_NOTE = "Harga menyesuaikan kebutuhan — hubungi kami untuk penawaran.";

const ktpPendiri: RequirementSeed = {
  label: "KTP seluruh pendiri/pengurus",
  description: "Pindaian berwarna, jelas, masih berlaku.",
  maxFiles: 10,
};
const npwpPendiri: RequirementSeed = {
  label: "NPWP seluruh pendiri/pengurus",
  description: "Bila sudah terintegrasi NIK, cukup KTP.",
  isRequired: false,
  maxFiles: 10,
};
const domisili: RequirementSeed = {
  label: "Bukti alamat usaha",
  description: "Sertifikat, perjanjian sewa, atau surat keterangan domisili.",
};

const namaUsahaFields: FormFieldDef[] = [
  {
    name: "proposedNames",
    label: "Usulan nama usaha (3 pilihan)",
    type: "textarea",
    required: true,
    help: "Tulis satu nama per baris, urut dari yang paling diinginkan.",
  },
  { name: "businessActivity", label: "Kegiatan usaha utama", type: "textarea", required: true },
  { name: "businessAddress", label: "Alamat usaha", type: "textarea", required: true },
];

export const categories: CategorySeed[] = [
  {
    slug: "legal-perizinan",
    name: "Legal & Perizinan",
    kbli: "69102",
    summary: "Pendirian badan usaha, perubahan akta, perizinan OSS, merek, dan konsultasi hukum.",
    description:
      "Kami membantu pelaku usaha mendirikan dan menjaga legalitas usahanya: dari pendirian PT/CV, pengurusan NIB dan perizinan berbasis risiko di OSS, perubahan anggaran dasar, hingga pendaftaran merek. Akta dibuat oleh notaris rekanan; kami mendampingi seluruh prosesnya.",
    icon: "scale",
    packages: [
      {
        slug: "pendirian-pt",
        name: "Pendirian PT",
        summary: "Akta pendirian, SK Kemenkum, NPWP badan, dan NIB.",
        estimatedDays: "7–14 hari kerja setelah dokumen lengkap",
        isFeatured: true,
        formSchema: [
          ...namaUsahaFields,
          {
            name: "authorizedCapital",
            label: "Rencana modal dasar (Rp)",
            type: "number",
            required: true,
          },
          {
            name: "shareholders",
            label: "Susunan pemegang saham & pengurus",
            type: "textarea",
            required: true,
            help: "Nama, jabatan (direktur/komisaris), dan persentase saham.",
          },
        ],
        requirements: [ktpPendiri, npwpPendiri, domisili],
      },
      {
        slug: "pendirian-pt-perorangan",
        name: "Pendirian PT Perorangan",
        summary: "Untuk usaha mikro dan kecil dengan satu pendiri.",
        estimatedDays: "3–7 hari kerja",
        formSchema: namaUsahaFields,
        requirements: [{ ...ktpPendiri, label: "KTP pendiri", maxFiles: 1 }, domisili],
      },
      {
        slug: "pendirian-cv",
        name: "Pendirian CV",
        summary: "Akta pendirian, pendaftaran di Kemenkum, NPWP, dan NIB.",
        estimatedDays: "7–10 hari kerja",
        formSchema: [
          ...namaUsahaFields,
          {
            name: "partners",
            label: "Sekutu aktif & pasif",
            type: "textarea",
            required: true,
          },
        ],
        requirements: [ktpPendiri, npwpPendiri, domisili],
      },
      {
        slug: "perubahan-akta",
        name: "Perubahan Anggaran Dasar / Akta",
        summary: "Perubahan pengurus, pemegang saham, modal, alamat, atau kegiatan usaha.",
        estimatedDays: "5–14 hari kerja",
        formSchema: [
          {
            name: "changeType",
            label: "Jenis perubahan",
            type: "select",
            required: true,
            options: ["Pengurus", "Pemegang saham", "Modal", "Alamat", "Kegiatan usaha", "Lainnya"],
          },
          { name: "changeDetail", label: "Rincian perubahan", type: "textarea", required: true },
        ],
        requirements: [
          { label: "Akta pendirian & seluruh akta perubahan", maxFiles: 10 },
          { label: "SK Kemenkum terakhir" },
          ktpPendiri,
        ],
      },
      {
        slug: "nib-perizinan-oss",
        name: "NIB & Perizinan Berusaha (OSS)",
        summary: "Pendaftaran NIB dan izin sesuai tingkat risiko usaha.",
        estimatedDays: "1–7 hari kerja (tergantung tingkat risiko)",
        isFeatured: true,
        formSchema: [
          { name: "businessActivity", label: "Kegiatan usaha", type: "textarea", required: true },
          {
            name: "entityType",
            label: "Bentuk usaha",
            type: "select",
            required: true,
            options: ["Perorangan", "PT", "PT Perorangan", "CV", "Koperasi", "Lainnya"],
          },
        ],
        requirements: [
          { label: "KTP penanggung jawab" },
          { label: "Akta & SK badan usaha (bila berbadan hukum)", isRequired: false, maxFiles: 5 },
          domisili,
        ],
      },
      {
        slug: "pendaftaran-merek",
        name: "Pendaftaran Merek",
        summary: "Penelusuran dan permohonan pendaftaran merek di DJKI.",
        estimatedDays: "Pengajuan 3–5 hari kerja; proses DJKI mengikuti ketentuan",
        formSchema: [
          { name: "brandName", label: "Nama merek", type: "text", required: true },
          {
            name: "goodsServices",
            label: "Barang/jasa yang dilindungi",
            type: "textarea",
            required: true,
          },
        ],
        requirements: [
          { label: "Logo/etiket merek (JPG/PNG)" },
          { label: "KTP pemohon" },
          { label: "Surat pernyataan UMK (bila usaha mikro/kecil)", isRequired: false },
        ],
      },
      {
        slug: "konsultasi-hukum",
        name: "Konsultasi Hukum",
        summary: "Sesi konsultasi untuk masalah hukum bisnis, kontrak, atau keluarga.",
        estimatedDays: "Jadwal disepakati",
        formSchema: [
          { name: "topic", label: "Topik konsultasi", type: "textarea", required: true },
          { name: "preferredDate", label: "Tanggal yang diinginkan", type: "date" },
        ],
        requirements: [{ label: "Dokumen pendukung (bila ada)", isRequired: false, maxFiles: 10 }],
      },
    ],
  },
  {
    slug: "konsultasi-pajak",
    name: "Konsultasi Pajak",
    kbli: "69202",
    summary: "Pelaporan SPT, pajak bulanan, perencanaan pajak, dan pendampingan pemeriksaan.",
    description:
      "Kepatuhan pajak yang tertib untuk badan usaha dan orang pribadi: pelaporan SPT, kewajiban bulanan, perencanaan pajak yang sesuai aturan, hingga pendampingan saat pemeriksaan.",
    icon: "receipt",
    packages: [
      {
        slug: "spt-tahunan-badan",
        name: "SPT Tahunan Badan",
        summary: "Penyusunan dan pelaporan SPT Tahunan PPh Badan.",
        estimatedDays: "5–10 hari kerja",
        isFeatured: true,
        formSchema: [
          { name: "taxYear", label: "Tahun pajak", type: "number", required: true },
          { name: "companyName", label: "Nama badan usaha", type: "text", required: true },
        ],
        requirements: [
          { label: "Laporan keuangan tahun pajak", maxFiles: 5 },
          { label: "Bukti potong/pungut yang diterima", isRequired: false, maxFiles: 20 },
          { label: "SPT tahun sebelumnya", isRequired: false },
        ],
      },
      {
        slug: "spt-tahunan-pribadi",
        name: "SPT Tahunan Orang Pribadi",
        summary: "Pelaporan SPT Tahunan untuk karyawan, profesional, dan pengusaha.",
        estimatedDays: "2–5 hari kerja",
        formSchema: [{ name: "taxYear", label: "Tahun pajak", type: "number", required: true }],
        requirements: [
          { label: "Bukti potong 1721-A1 / A2", isRequired: false, maxFiles: 5 },
          { label: "Daftar harta & utang", isRequired: false },
        ],
      },
      {
        slug: "pajak-bulanan-umkm",
        name: "Pembukuan & Pajak Bulanan UMKM",
        summary: "Pencatatan, penghitungan, dan pelaporan pajak bulanan.",
        estimatedDays: "Berlangganan bulanan",
        requirements: [{ label: "Rekap penjualan & pembelian bulan berjalan", maxFiles: 10 }],
      },
      {
        slug: "pendampingan-pemeriksaan-pajak",
        name: "Pendampingan Pemeriksaan Pajak",
        summary: "Pendampingan saat menerima SP2DK atau pemeriksaan.",
        estimatedDays: "Menyesuaikan jadwal pemeriksaan",
        requirements: [
          { label: "Surat dari kantor pajak (SP2DK / SPHP)", maxFiles: 5 },
          { label: "Dokumen pendukung", isRequired: false, maxFiles: 20 },
        ],
      },
    ],
  },
  {
    slug: "konsultasi-bisnis",
    name: "Konsultasi Bisnis",
    kbli: "70209",
    summary: "Struktur usaha, SOP, studi kelayakan, dan pendampingan manajemen.",
    description:
      "Membantu pemilik usaha menata fondasi bisnis: memilih bentuk usaha yang tepat, menyusun SOP, menilai kelayakan usaha baru, dan merapikan tata kelola.",
    icon: "briefcase",
    packages: [
      {
        slug: "konsultasi-struktur-usaha",
        name: "Konsultasi Struktur Usaha",
        summary: "Memilih bentuk badan usaha dan struktur kepemilikan yang tepat.",
        estimatedDays: "1 sesi",
        isFeatured: true,
        requirements: [{ label: "Gambaran rencana usaha", isRequired: false }],
      },
      {
        slug: "penyusunan-sop",
        name: "Penyusunan SOP",
        summary: "Prosedur operasional baku untuk divisi atau seluruh usaha.",
        estimatedDays: "2–4 minggu",
        requirements: [{ label: "Struktur organisasi & proses yang berjalan", isRequired: false }],
      },
      {
        slug: "studi-kelayakan-usaha",
        name: "Studi Kelayakan Usaha",
        summary: "Analisis pasar, operasional, legal, dan keuangan untuk usaha baru.",
        estimatedDays: "3–6 minggu",
        requirements: [{ label: "Proposal / gambaran usaha", isRequired: false }],
      },
    ],
  },
  {
    slug: "properti",
    name: "Properti & Pengembangan",
    kbli: "68111, 68210",
    summary: "Pemasaran jual-beli/sewa properti, pengecekan legalitas, dan pengembangan hunian.",
    description:
      "Perantara jual-beli dan sewa properti dengan pemeriksaan legalitas yang cermat, serta pengembangan bangunan dan lahan hunian. Akta jual beli dibuat oleh PPAT rekanan.",
    icon: "building",
    packages: [
      {
        slug: "pengecekan-legalitas-properti",
        name: "Pengecekan Legalitas Properti",
        summary: "Pemeriksaan sertifikat, PBB, dan status tanah sebelum transaksi.",
        estimatedDays: "3–7 hari kerja",
        isFeatured: true,
        formSchema: [
          { name: "propertyLocation", label: "Lokasi properti", type: "textarea", required: true },
          {
            name: "certificateType",
            label: "Jenis sertifikat",
            type: "select",
            required: true,
            options: ["SHM", "HGB", "SHGB", "Girik / lainnya", "Belum tahu"],
          },
        ],
        requirements: [
          { label: "Salinan sertifikat" },
          { label: "SPPT PBB terakhir", isRequired: false },
        ],
      },
      {
        slug: "pendampingan-jual-beli-properti",
        name: "Pendampingan Jual-Beli / Sewa Properti",
        summary: "Pemasaran, negosiasi, dan pendampingan hingga transaksi di PPAT.",
        estimatedDays: "Menyesuaikan transaksi",
        formSchema: [
          {
            name: "role",
            label: "Anda sebagai",
            type: "select",
            required: true,
            options: ["Penjual", "Pembeli", "Pemilik (sewa)", "Penyewa"],
          },
          {
            name: "propertyDetail",
            label: "Keterangan properti",
            type: "textarea",
            required: true,
          },
        ],
        requirements: [
          { label: "Dokumen properti (bila penjual/pemilik)", isRequired: false, maxFiles: 10 },
        ],
      },
    ],
  },
];

export const faqs = [
  {
    question: "Apakah Rumah Legal Indonesia badan usaha resmi?",
    answer:
      "Ya. PT Rumah Legal Indonesia adalah perseroan terbatas yang disahkan dengan SK Kemenkum Nomor AHU-0098439.AH.01.01.Tahun 2026, berkedudukan di Kota Banjarmasin.",
  },
  {
    question: "Apakah saya harus datang ke kantor?",
    answer:
      "Tidak harus. Sebagian besar layanan dapat diproses secara daring: Anda mengunggah dokumen dan memantau progres lewat akun Anda. Penandatanganan akta tetap dilakukan di hadapan notaris sesuai ketentuan.",
  },
  {
    question: "Bagaimana cara memantau progres pengurusan?",
    answer:
      "Setiap order memiliki kode (misalnya RLI-2612-0007). Masuk ke akun Anda atau gunakan halaman Cek Status Order untuk melihat tahap terkini.",
  },
  {
    question: "Bagaimana data dan dokumen saya dijaga?",
    answer:
      "Dokumen disimpan di server kami sendiri, hanya dapat diakses oleh Anda dan petugas yang menangani order Anda, sesuai Undang-Undang Pelindungan Data Pribadi.",
  },
  {
    question: "Berapa biaya layanannya?",
    answer:
      "Biaya bergantung pada jenis dan kerumitan pekerjaan. Hubungi kami untuk penawaran tertulis sebelum pekerjaan dimulai — tanpa biaya tersembunyi.",
  },
];

export const articleCategories = [
  { slug: "perizinan-usaha", name: "Perizinan Usaha" },
  { slug: "hukum-bisnis", name: "Hukum Bisnis" },
  { slug: "perpajakan", name: "Perpajakan" },
  { slug: "properti", name: "Properti" },
];

// Pengaturan situs yang kelak bisa diubah admin (tabel Setting).
export const settings: Record<string, unknown> = {
  "company.profile": {
    name: "PT Rumah Legal Indonesia",
    skAhu: "AHU-0098439.AH.01.01.Tahun 2026",
    address:
      "Jl. Adhyaksa, Komplek Ruko Kayutangi Blok E No. 3, Sungai Miai, Banjarmasin Utara, Kota Banjarmasin, Kalimantan Selatan",
  },
  "contact.officeHours": "Senin–Jumat, 08.00–16.00 WITA",
  "order.uploadMaxMb": 10,
};
