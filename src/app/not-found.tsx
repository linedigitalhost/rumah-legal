import { NotFoundContent } from "@/components/public/not-found-content";
import { SiteFooter } from "@/components/public/site-footer";
import { SiteHeader } from "@/components/public/site-header";

export const metadata = { title: "Halaman tidak ditemukan" };

// 404 untuk alamat yang tidak cocok dengan rute mana pun. Berada di luar grup (public),
// jadi header/footer dipasang di sini. notFound() dari dalam (public) memakai
// src/app/(public)/not-found.tsx agar header tidak dobel.
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="konten" className="flex flex-1 items-center">
        <NotFoundContent />
      </main>
      <SiteFooter />
    </>
  );
}
