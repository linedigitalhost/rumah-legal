import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-ivory px-4 py-12">
      <Link href="/" className="mb-8 text-center font-serif text-xl font-semibold text-navy-900">
        Rumah Legal Indonesia
      </Link>
      <div className="w-full max-w-md">{children}</div>
    </main>
  );
}
