import { NotFoundContent } from "@/components/public/not-found-content";

// notFound() dari halaman publik (mis. slug layanan yang tidak ada). Header & footer sudah
// dari layout (public).
export default function PublicNotFound() {
  return <NotFoundContent />;
}
