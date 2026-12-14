import type { TiptapDoc, TiptapNode } from "../../src/lib/article-nodes";

export type ArticleSeed = {
  slug: string;
  title: string;
  categorySlug: string;
  excerpt: string;
  seoTitle: string;
  seoDescription: string;
  contentJson: TiptapDoc;
};

const h2 = (text: string): TiptapNode => ({
  type: "heading",
  attrs: { level: 2 },
  content: [{ type: "text", text }],
});

const p = (text: string): TiptapNode => ({
  type: "paragraph",
  content: [{ type: "text", text }],
});

const ul = (items: string[]): TiptapNode => ({
  type: "bulletList",
  content: items.map((item) => ({
    type: "listItem",
    content: [p(item)],
  })),
});

const quote = (text: string): TiptapNode => ({
  type: "blockquote",
  content: [p(text)],
});

export const initialArticles: ArticleSeed[] = [
  {
    slug: "memilih-pt-pt-perorangan-atau-cv-untuk-usaha",
    title: "Memilih Bentuk Badan Usaha: PT, PT Perorangan, atau CV",
    categorySlug: "hukum-bisnis",
    excerpt:
      "Ringkasan perbedaan PT, PT Perorangan, dan CV dari sisi jumlah pendiri, pemisahan harta, serta kebutuhan kerja sama usaha.",
    seoTitle: "Memilih PT, PT Perorangan, atau CV | Rumah Legal",
    seoDescription:
      "Kenali perbedaan PT, PT Perorangan, dan CV sebelum mendirikan badan usaha di Indonesia.",
    contentJson: {
      type: "doc",
      content: [
        p(
          "Sebelum mendaftarkan usaha secara resmi, Anda perlu menentukan bentuk badan usaha yang paling sesuai dengan skala rencana dan susunan pemodal. Pemilihan bentuk sejak awal membantu menghindari perubahan struktur berulang di kemudian hari.",
        ),
        h2("Perbedaan Utama Ketiga Bentuk Usaha"),
        ul([
          "Perseroan Terbatas (PT): berbadan hukum, didirikan oleh dua pihak atau lebih melalui akta notaris rekanan dan pengesahan Kementerian Hukum.",
          "PT Perorangan: berbadan hukum yang dapat didirikan oleh satu warga negara Indonesia untuk skala usaha mikro dan kecil.",
          "Persekutuan Komanditer (CV): badan usaha bukan berbadan hukum yang membedakan sekutu aktif dan sekutu pasif melalui akta notaris rekanan.",
        ]),
        h2("Pertimbangan Memilih Bentuk yang Tepat"),
        p(
          "Bila Anda berencana menggandeng mitra pemodal, mengikuti pengadaan besar, atau memisahkan tanggung jawab hukum secara tegas antara harta pribadi dan perusahaan, PT umumnya menjadi pilihan yang lebih siap.",
        ),
        quote(
          "[Perlu verifikasi sebelum terbit: sesuaikan batas kriteria modal usaha mikro dan kecil untuk PT Perorangan dengan ketentuan peraturan pemerintah terbaru pada saat artikel diterbitkan.]",
        ),
      ],
    },
  },
  {
    slug: "dokumen-awal-sebelum-pendirian-pt",
    title: "Dokumen Awal yang Perlu Disiapkan Sebelum Pendirian PT",
    categorySlug: "perizinan-usaha",
    excerpt:
      "Daftar persiapan nama perusahaan, KBLI, domisili, dan data pengurus sebelum proses pembuatan akta bersama notaris rekanan.",
    seoTitle: "Persiapan Dokumen Pendirian PT | Rumah Legal Indonesia",
    seoDescription:
      "Persiapan nama usaha, KBLI, alamat usaha, dan identitas pengurus sebelum mendirikan PT.",
    contentJson: {
      type: "doc",
      content: [
        p(
          "Proses pendirian PT berjalan lebih lancar apabila data dasar para pendiri sudah sepakat sebelum penyusunan akta dimulai bersama notaris rekanan.",
        ),
        h2("Data yang Perlu Disiapkan Sejak Awal"),
        ul([
          "Tiga alternatif usulan nama PT yang masing-masing terdiri atas tiga kata bahasa Indonesia.",
          "Identitas seluruh pendiri, direksi, dan dewan komisaris (Kartu Tanda Penduduk serta NPWP aktif atau NIK yang telah terpadu).",
          "Susunan persentase kepemilikan saham serta besaran modal dasar dan modal disetor.",
          "Pilihan kode Klasifikasi Baku Lapangan Usaha Indonesia (KBLI) yang mencerminkan kegiatan usaha utama Anda.",
          "Bukti penguasaan alamat usaha sesuai ketentuan tata ruang daerah.",
        ]),
        h2("Peran Pendampingan"),
        p(
          "Akta pendirian dibuat oleh notaris rekanan sesuai kewenangannya. Kami mendampingi penyiapan data, pengecekan ketersediaan nama, hingga pengurusan pengesahan Kementerian Hukum dan penerbitan NIB.",
        ),
        quote(
          "[Perlu verifikasi sebelum terbit: cantumkan catatan ketentuan alamat kantor virtual atau zona usaha khusus Kota Banjarmasin bila berlaku untuk bidang usaha tertentu.]",
        ),
      ],
    },
  },
  {
    slug: "memahami-nib-dan-pemilihan-kbli-di-oss",
    title: "Memahami NIB dan Ketepatan Pemilihan KBLI pada Sistem OSS",
    categorySlug: "perizinan-usaha",
    excerpt:
      "Mengapa kode KBLI menentukan tingkat risiko perizinan usaha Anda dalam sistem Online Single Submission (OSS).",
    seoTitle: "Panduan NIB dan Pemilihan KBLI di Sistem OSS",
    seoDescription:
      "Penjelasan peran Nomor Induk Berusaha (NIB) dan ketepatan pemilihan kode KBLI pada sistem OSS.",
    contentJson: {
      type: "doc",
      content: [
        p(
          "Nomor Induk Berusaha (NIB) adalah identitas resmi pelaku usaha yang diterbitkan melalui sistem Online Single Submission (OSS). Selain sebagai identitas, NIB juga menjadi dasar pemenuhan standar perizinan berbasis risiko.",
        ),
        h2("Mengapa Kode KBLI Harus Tepat?"),
        p(
          "Setiap kegiatan usaha memiliki kode Klasifikasi Baku Lapangan Usaha Indonesia (KBLI) lima digit. Tingkat risiko rendah, menengah, atau tinggi pada suatu kode menentukan apakah cukup dengan NIB atau memerlukan sertifikat standar dan izin lanjutan.",
        ),
        ul([
          "Pastikan KBLI di akta pendirian selaras dengan kegiatan nyata perusahaan di lapangan.",
          "Hindari mencantumkan terlalu banyak kode KBLI yang tidak dijalankan agar kewajiban pelaporan tidak membebani operasional.",
          "Periksa kesesuaian lokasi usaha terhadap rencana tata ruang sebelum mengajukan perizinan.",
        ]),
        quote(
          "[Perlu verifikasi sebelum terbit: verifikasi nomor KBLI edisi terbaru yang berlaku pada sistem OSS saat artikel ini diterbitkan.]",
        ),
      ],
    },
  },
  {
    slug: "langkah-awal-kepatuhan-pajak-badan-usaha",
    title: "Langkah Awal Kepatuhan Pajak Setelah Badan Usaha Terdaftar",
    categorySlug: "perpajakan",
    excerpt:
      "Hal-hal administratif pajak yang perlu diperhatikan pemilik usaha segera setelah akta dan NPWP badan terbit.",
    seoTitle: "Kepatuhan Pajak Awal Badan Usaha | Rumah Legal",
    seoDescription:
      "Checklist administrasi perpajakan setelah badan usaha memperoleh pengesahan dan NPWP.",
    contentJson: {
      type: "doc",
      content: [
        p(
          "Banyak pelaku usaha beranggapan kewajiban perpajakan baru dimulai ketika transaksi sudah besar. Padahal, status wajib pajak badan aktif langsung menimbulkan kewajiban pelaporan berkala sekalipun usaha masih dalam tahap persiapan.",
        ),
        h2("Administrasi Awal yang Perlu Diperiksa"),
        ul([
          "Memastikan aktivasi akun layanan perpajakan daring milik perusahaan menggunakan email resmi perusahaan.",
          "Mencatat batas waktu penyampaian SPT Masa dan SPT Tahunan badan secara tertib.",
          "Menyimpan bukti transaksi, kontrak kerja sama, serta bukti potong pajak sejak bulan pertama berdiri.",
          "Menilai apakah perusahaan perlu dikukuhkan sebagai Pengusaha Kena Pajak (PKP) sesuai batasan omzet atau tuntutan mitra kerja.",
        ]),
        quote(
          "[Perlu verifikasi sebelum terbit: konfirmasi detail skema tarif PPh Final UMKM maupun batas peredaran bruto PKP sesuai ketentuan perpajakan terbaru sebelum ditayangkan.]",
        ),
      ],
    },
  },
  {
    slug: "mengenal-sp2dk-dan-penyiapan-tanggapannya",
    title: "Mengenal SP2DK dan Langkah Penyiapan Tanggapan Tertulis",
    categorySlug: "perpajakan",
    excerpt:
      "Apa arti Surat Permintaan Penjelasan atas Data dan/atau Keterangan (SP2DK) serta sikap tepat saat menerimanya.",
    seoTitle: "Mengenal SP2DK dan Cara Menyiapkan Tanggapannya",
    seoDescription:
      "Penjelasan tentang SP2DK pajak serta langkah penyusunan tanggapan berbasis data pembukuan.",
    contentJson: {
      type: "doc",
      content: [
        p(
          "Menerima Surat Permintaan Penjelasan atas Data dan/atau Keterangan (SP2DK) dari kantor pajak bukan berarti perusahaan langsung dikenai sanksi. Surat ini merupakan sarana klarifikasi atas perbedaan data pelaporan dengan data pembanding yang dimiliki otoritas pajak.",
        ),
        h2("Langkah Tertib Menanggapi SP2DK"),
        ul([
          "Baca batas waktu tanggapan yang tercantum pada surat dan catat identitas petugas penanggung jawab.",
          "Bandingkan rincian data pada surat dengan pembukuan, rekening koran usaha, faktur, dan bukti potong milik Anda.",
          "Susun tanggapan tertulis secara objektif disertai salinan dokumen pendukung yang relevan.",
          "Bila ditemukan kekeliruan hitung pada laporan terdahulu, konsultasikan rencana pembetulan sebelum jatuh tempo.",
        ]),
        quote(
          "[Perlu verifikasi sebelum terbit: tenggat tanggapan mengikuti tanggal yang tertera pada masing-masing surat resmi atau aturan tata cara pengawasan yang berlaku.]",
        ),
      ],
    },
  },
  {
    slug: "pemeriksaan-legalitas-sebelum-transaksi-properti",
    title: "Pemeriksaan Awal Legalitas Sebelum Transaksi Jual-Beli Properti",
    categorySlug: "properti",
    excerpt:
      "Aspek dokumen sertifikat, PBB, dan kewenangan penjual yang perlu dipastikan sebelum membayar tanda jadi properti.",
    seoTitle: "Pemeriksaan Legalitas Jual-Beli Properti | Rumah Legal",
    seoDescription:
      "Panduan pengecekan sertifikat, tunggakan PBB, dan kewenangan penjual sebelum transaksi properti.",
    contentJson: {
      type: "doc",
      content: [
        p(
          "Transaksi properti bernilai besar menuntut ketelitian sejak sebelum penandatanganan perjanjian pengikatan jual-beli. Pemeriksaan dokumen di awal melindungi pembeli maupun penjual dari sengketa kepemilikan.",
        ),
        h2("Poin Pemeriksaan Sebelum Pembayaran Tanda Jadi"),
        ul([
          "Memastikan jenis dan keaslian sertifikat hak atas tanah melalui pengecekan resmi di kantor pertanahan oleh PPAT rekanan.",
          "Memeriksa identitas penjual, status perkawinan atau persetujuan ahli waris bila harta bersama atau warisan.",
          "Memastikan Pajak Bumi dan Bangunan (PBB) tahun-tahun sebelumnya telah lunas.",
          "Menyepakati pembagian kewajiban pajak penjualan, pajak pembelian, serta biaya akta secara tertulis di awal.",
        ]),
        p(
          "Akta jual-beli dibuat oleh Pejabat Pembuat Akta Tanah (PPAT) sesuai wilayah kerjanya; tim kami mendampingi penyiapan dokumen dan koordinasi prosesnya.",
        ),
        quote(
          "[Perlu verifikasi sebelum terbit: verifikasi besaran tarif pajak daerah BPHTB dan PPh final pengalihan hak atas tanah sesuai lokasi properti sebelum dicantumkan.]",
        ),
      ],
    },
  },
  {
    slug: "pentingnya-perjanjian-kerja-sama-tertulis-untuk-usaha",
    title: "Mengapa Perjanjian Kerja Sama Tertulis Penting Bagi Pelaku Usaha",
    categorySlug: "hukum-bisnis",
    excerpt:
      "Menyepakati hak, kewajiban, pembagian hasil, dan jalan keluar sengketa secara tertulis sebelum usaha berjalan.",
    seoTitle: "Pentingnya Perjanjian Kerja Sama Tertulis | Rumah Legal",
    seoDescription:
      "Poin penting yang perlu diatur dalam perjanjian kerja sama usaha agar hubungan mitra tetap sehat.",
    contentJson: {
      type: "doc",
      content: [
        p(
          "Banyak usaha bersama dimulai atas dasar saling percaya tanpa dokumen kesepakatan tertulis. Masalah biasanya muncul justru ketika usaha berkembang atau saat salah satu mitra ingin mengundurkan diri.",
        ),
        h2("Butir Penting dalam Perjanjian Kerja Sama"),
        ul([
          "Nilai kontribusi masing-masing pihak, baik berupa modal uang, aset, maupun keahlian kerja.",
          "Pembagian tugas operasional dan wewenang penandatanganan kontrak dengan pihak ketiga.",
          "Tata cara pembagian keuntungan maupun penanggungan kerugian secara berkala.",
          "Mekanisme pengalihan hak atau pengakhiran kerja sama apabila salah satu pihak berhalangan.",
        ]),
        quote(
          "[Perlu verifikasi sebelum terbit: sesuaikan forum penyelesaian sengketa dengan domisili para pihak dan jenis perjanjian yang disusun.]",
        ),
      ],
    },
  },
];
