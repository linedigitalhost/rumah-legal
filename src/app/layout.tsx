import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";

// Font merek (docs/DESIGN-SYSTEM.md): judul serif, isi sans.
const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Rumah Legal Indonesia — Konsultan Hukum, Pajak, Bisnis & Properti",
    template: "%s | Rumah Legal Indonesia",
  },
  description:
    "PT Rumah Legal Indonesia, Banjarmasin: pendirian usaha, perizinan, konsultasi pajak, konsultasi bisnis, dan properti.",
  applicationName: "Rumah Legal Indonesia",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "Rumah Legal Indonesia",
  },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${playfair.variable} ${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
