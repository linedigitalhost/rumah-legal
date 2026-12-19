import type { Metadata } from "next";
import Link from "next/link";

import { type LegalSection, LegalDocument } from "@/components/public/legal-document";
import { company, contact } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";

// RANCANGAN — wajib ditinjau tim hukum Rumah Legal sebelum situs diluncurkan
// (docs/PROGRESS.md, Pertanyaan Terbuka). Isi mengikuti cara aplikasi ini benar-benar
// memproses data; ubah teks ini bila alurnya berubah.

export const metadata: Metadata = pageMetadata({
  title: "Kebijakan Privasi",
  description: `Cara ${company.name} mengumpulkan, menggunakan, dan melindungi data pribadi Anda sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.`,
  path: "/kebijakan-privasi",
});

const UPDATED = "19 Desember 2026";

export default function PrivacyPage() {
  const { address } = company;
  const contactLine = contact.email ? (
    <>
      email <a href={`mailto:${contact.email}`}>{contact.email}</a> atau{" "}
    </>
  ) : null;

  const sections: LegalSection[] = [
    {
      id: "pengendali",
      title: "Siapa kami",
      body: (
        <>
          <p>
            Kebijakan ini berlaku untuk situs dan layanan daring <strong>{company.name}</strong>{" "}
            (&quot;kami&quot;), perseroan terbatas yang disahkan dengan SK {company.legal.skAhu},
            beralamat di {address.street}, {address.district}, {address.city}, {address.province}.
          </p>
          <p>
            Dalam pengertian Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU
            PDP), kami bertindak sebagai <strong>pengendali data pribadi</strong> atas data yang
            Anda berikan kepada kami.
          </p>
        </>
      ),
    },
    {
      id: "data",
      title: "Data yang kami kumpulkan",
      body: (
        <>
          <ul>
            <li>
              <strong>Formulir kontak:</strong> nama, nomor telepon/WhatsApp, email (opsional),
              layanan yang diminati, dan isi pesan.
            </li>
            <li>
              <strong>Akun klien dan pemesanan layanan:</strong> data identitas dan dokumen yang
              diperlukan untuk layanan yang Anda pesan — misalnya KTP, NPWP, akta, sertifikat, atau
              laporan keuangan. Sebagian dokumen ini memuat data pribadi yang bersifat spesifik.
            </li>
            <li>
              <strong>Data teknis:</strong> kami menggunakan alamat IP untuk menjaga keamanan situs,
              misalnya untuk membatasi pengiriman formulir berulang. Catatan sesi masuk dapat memuat
              alamat IP dan informasi peramban. Catatan aktivitas tertentu, seperti percobaan masuk
              yang gagal dan unduhan dokumen, dapat memuat alamat IP dan waktu kejadian.
            </li>
          </ul>
          <p>
            Kami tidak menggunakan cookie iklan atau pelacak pihak ketiga. Cookie hanya dipakai
            untuk menjaga sesi masuk akun Anda.
          </p>
        </>
      ),
    },
    {
      id: "tujuan",
      title: "Tujuan dan dasar pemrosesan",
      body: (
        <ul>
          <li>
            Menanggapi pertanyaan dan permintaan konsultasi Anda — berdasarkan{" "}
            <strong>persetujuan</strong> yang Anda berikan saat mengirim formulir.
          </li>
          <li>
            Menjalankan layanan yang Anda pesan, termasuk menyiapkan dan mengajukan dokumen ke
            instansi terkait — berdasarkan <strong>pemenuhan perjanjian</strong> dengan Anda.
          </li>
          <li>
            Memenuhi kewajiban hukum, misalnya kewajiban penyimpanan dokumen dan pelaporan kepada
            instansi yang berwenang — berdasarkan <strong>kewajiban hukum</strong>.
          </li>
          <li>Menjaga keamanan situs dan mencegah penyalahgunaan.</li>
        </ul>
      ),
    },
    {
      id: "berbagi",
      title: "Kepada siapa data dibagikan",
      body: (
        <>
          <p>
            Kami tidak menjual data pribadi Anda. Kami membagikan data pribadi bila diperlukan untuk
            menjalankan layanan, mengoperasikan situs, atau memenuhi kewajiban hukum:
          </p>
          <ul>
            <li>notaris dan PPAT rekanan, untuk pembuatan akta;</li>
            <li>
              instansi pemerintah terkait, seperti Kementerian Hukum, sistem OSS, Direktorat
              Jenderal Pajak, DJKI, atau Badan Pertanahan Nasional, sesuai layanan yang Anda pesan;
            </li>
            <li>Brevo, untuk mengirim email terkait akun atau layanan Anda;</li>
            <li>Cloudflare, untuk meneruskan lalu lintas dan membantu menjaga keamanan situs;</li>
            <li>
              Google Drive, untuk menyimpan salinan cadangan yang kami enkripsi sebelum dikirim;
            </li>
            <li>
              pihak lain bila diwajibkan oleh peraturan perundang-undangan atau putusan pengadilan.
            </li>
          </ul>
          <p>Penyedia layanan tersebut dapat memproses data di luar Indonesia.</p>
          <p>
            Peta lokasi kantor di halaman Kontak disediakan oleh Google dan baru dimuat setelah Anda
            memilih untuk menampilkannya.
          </p>
        </>
      ),
    },
    {
      id: "penyimpanan",
      title: "Penyimpanan dan keamanan",
      body: (
        <>
          <p>
            Data utama kami simpan di server di Indonesia. Dokumen pribadi disimpan secara tertutup.
            Untuk mengunduh dokumen pesanan, Anda harus masuk ke akun. Kami memeriksa izin setiap
            kali dokumen diminta. Klien dapat mengunduh dokumen yang tersedia untuk pesanannya. Staf
            dapat mengakses dokumen pesanan yang ditugaskan kepadanya. Administrator, administrator
            utama, dan direktur memiliki akses lintas pesanan.
          </p>
          <p>
            Koneksi ke situs dienkripsi (HTTPS). Kami mencatat aktivitas tertentu, termasuk unduhan
            dokumen pesanan dan perubahan status pesanan.
          </p>
          <p>
            Data formulir kontak yang tidak berlanjut menjadi layanan kami simpan paling lama 2
            (dua) tahun. Data dan dokumen layanan kami simpan selama hubungan layanan berlangsung
            dan sesudahnya selama diwajibkan oleh peraturan perundang-undangan (misalnya dokumen
            perpajakan), lalu dihapus atau dianonimkan.
          </p>
        </>
      ),
    },
    {
      id: "hak",
      title: "Hak Anda",
      body: (
        <>
          <p>Sesuai UU PDP, Anda berhak untuk:</p>
          <ul>
            <li>mendapatkan informasi tentang pemrosesan data pribadi Anda;</li>
            <li>mengakses dan memperoleh salinan data pribadi Anda;</li>
            <li>memperbaiki data yang tidak akurat atau tidak lengkap;</li>
            <li>
              meminta penghapusan data, sepanjang tidak ada kewajiban hukum untuk menyimpannya;
            </li>
            <li>menarik kembali persetujuan yang telah Anda berikan;</li>
            <li>mengajukan keberatan atau pengaduan atas pemrosesan data pribadi Anda.</li>
          </ul>
          <p>
            Ajukan permintaan melalui {contactLine}
            <Link href="/kontak">halaman Kontak</Link>. Kami akan menanggapinya sesuai jangka waktu
            yang ditentukan peraturan perundang-undangan.
          </p>
        </>
      ),
    },
    {
      id: "insiden",
      title: "Kegagalan pelindungan data",
      body: (
        <p>
          Bila terjadi kegagalan pelindungan data pribadi yang berdampak pada Anda, kami akan
          memberi tahu Anda dan pihak berwenang sesuai ketentuan UU PDP, beserta langkah yang kami
          ambil.
        </p>
      ),
    },
    {
      id: "perubahan",
      title: "Perubahan kebijakan",
      body: (
        <p>
          Kebijakan ini dapat diperbarui mengikuti perubahan layanan atau peraturan. Tanggal
          pembaruan terakhir tercantum di bagian atas halaman ini.
        </p>
      ),
    },
  ];

  return (
    <LegalDocument
      title="Kebijakan Privasi"
      description="Bagaimana kami mengumpulkan, menggunakan, dan melindungi data pribadi Anda."
      updatedAt={UPDATED}
      sections={sections}
    />
  );
}
