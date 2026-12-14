import type { Metadata } from "next";
import Link from "next/link";

import { type LegalSection, LegalDocument } from "@/components/public/legal-document";
import { company } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";

// RANCANGAN — wajib ditinjau tim hukum Rumah Legal sebelum situs diluncurkan
// (docs/PROGRESS.md, Pertanyaan Terbuka).

export const metadata: Metadata = pageMetadata({
  title: "Syarat & Ketentuan",
  description: `Syarat dan ketentuan penggunaan situs serta layanan ${company.name}.`,
  path: "/syarat-ketentuan",
});

const UPDATED = "14 Desember 2026";

const sections: LegalSection[] = [
  {
    id: "umum",
    title: "Ketentuan umum",
    body: (
      <>
        <p>
          Syarat & ketentuan ini mengatur penggunaan situs dan layanan{" "}
          <strong>{company.name}</strong> (&quot;kami&quot;). Dengan menggunakan situs atau memesan
          layanan, Anda dianggap telah membaca dan menyetujuinya.
        </p>
        <p>
          Informasi di situs ini bersifat umum dan <strong>bukan nasihat hukum</strong> untuk
          keadaan Anda. Nasihat yang mengikat hanya diberikan setelah kami memahami kasus Anda dalam
          konsultasi.
        </p>
      </>
    ),
  },
  {
    id: "layanan",
    title: "Lingkup layanan",
    body: (
      <>
        <p>
          Lingkup, biaya, dan perkiraan waktu setiap pekerjaan dituangkan dalam{" "}
          <strong>penawaran tertulis</strong> yang Anda setujui sebelum pekerjaan dimulai. Pekerjaan
          di luar penawaran tersebut memerlukan persetujuan tambahan.
        </p>
        <p>
          Akta autentik dibuat oleh notaris atau PPAT sesuai kewenangannya. Kami mendampingi
          prosesnya dan tidak bertindak sebagai notaris atau PPAT.
        </p>
      </>
    ),
  },
  {
    id: "kewajiban",
    title: "Kewajiban klien",
    body: (
      <ul>
        <li>memberikan data dan dokumen yang benar, lengkap, dan sah;</li>
        <li>memberi tahu kami bila ada perubahan data yang memengaruhi pekerjaan;</li>
        <li>menanggapi permintaan dokumen atau konfirmasi dalam waktu yang wajar;</li>
        <li>membayar biaya sesuai penawaran yang telah disetujui.</li>
      </ul>
    ),
  },
  {
    id: "biaya",
    title: "Biaya dan pembayaran",
    body: (
      <>
        <p>
          Biaya jasa kami terpisah dari biaya resmi negara (misalnya PNBP) dan biaya pihak ketiga
          seperti notaris, yang dirinci dalam penawaran. Ketentuan uang muka, pelunasan, dan
          pengembalian dana mengikuti penawaran atau perjanjian untuk masing-masing pekerjaan.
        </p>
        <p>
          Biaya resmi yang sudah dibayarkan kepada instansi tidak dapat kami tarik kembali bila
          pekerjaan dibatalkan.
        </p>
      </>
    ),
  },
  {
    id: "waktu",
    title: "Perkiraan waktu",
    body: (
      <p>
        Waktu penyelesaian yang kami sampaikan adalah perkiraan, dihitung sejak dokumen dinyatakan
        lengkap. Waktu dapat berubah karena proses di instansi pemerintah, notaris, atau pihak lain
        di luar kendali kami. Kami akan mengabarkan bila terjadi keterlambatan.
      </p>
    ),
  },
  {
    id: "kerahasiaan",
    title: "Kerahasiaan",
    body: (
      <p>
        Kami menjaga kerahasiaan informasi dan dokumen Anda, dan hanya mengungkapkannya kepada pihak
        yang diperlukan untuk menjalankan layanan atau bila diwajibkan oleh hukum. Rincian
        pemrosesan data pribadi diatur dalam{" "}
        <Link href="/kebijakan-privasi">Kebijakan Privasi</Link>.
      </p>
    ),
  },
  {
    id: "tanggung-jawab",
    title: "Batas tanggung jawab",
    body: (
      <p>
        Kami bekerja dengan cermat sesuai standar profesi. Kami tidak bertanggung jawab atas
        kerugian yang timbul dari data atau dokumen tidak benar yang diberikan klien, keputusan
        instansi pemerintah, atau keadaan kahar. Tanggung jawab kami atas suatu pekerjaan paling
        banyak sebesar biaya jasa yang telah dibayarkan untuk pekerjaan tersebut.
      </p>
    ),
  },
  {
    id: "situs",
    title: "Penggunaan situs",
    body: (
      <p>
        Isi situs ini, termasuk teks, logo, dan desain, adalah milik kami. Anda tidak boleh
        menyalahgunakan situs, misalnya mengirim formulir secara massal, mencoba mengakses data
        orang lain, atau mengganggu sistem.
      </p>
    ),
  },
  {
    id: "hukum",
    title: "Hukum yang berlaku dan penyelesaian sengketa",
    body: (
      <p>
        Syarat & ketentuan ini tunduk pada hukum Republik Indonesia. Sengketa diselesaikan terlebih
        dahulu secara musyawarah; bila tidak tercapai kesepakatan, diselesaikan melalui Pengadilan
        Negeri Banjarmasin.
      </p>
    ),
  },
  {
    id: "perubahan",
    title: "Perubahan",
    body: (
      <p>
        Kami dapat memperbarui syarat & ketentuan ini. Perubahan tidak berlaku surut terhadap
        pekerjaan yang penawarannya sudah Anda setujui.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalDocument
      title="Syarat & Ketentuan"
      description="Ketentuan penggunaan situs dan layanan kami."
      updatedAt={UPDATED}
      sections={sections}
    />
  );
}
