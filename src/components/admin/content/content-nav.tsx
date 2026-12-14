import Link from "next/link";
import { FileText, FolderOpen, HelpCircle, MessageSquareQuote, Users } from "lucide-react";

import { cn } from "@/lib/utils";

type ContentTabKey = "artikel" | "kategori" | "testimoni" | "tim" | "faq";

const TABS: {
  key: ContentTabKey;
  label: string;
  href: string;
  icon: typeof FileText;
  ready: boolean;
}[] = [
  { key: "artikel", label: "Artikel", href: "/admin/konten", icon: FileText, ready: true },
  {
    key: "kategori",
    label: "Kategori Artikel",
    href: "/admin/konten/kategori",
    icon: FolderOpen,
    ready: true,
  },
  {
    key: "testimoni",
    label: "Testimoni",
    href: "/admin/konten/testimoni",
    icon: MessageSquareQuote,
    ready: false,
  },
  { key: "tim", label: "Tim", href: "/admin/konten/tim", icon: Users, ready: false },
  { key: "faq", label: "FAQ", href: "/admin/konten/faq", icon: HelpCircle, ready: false },
];

export function ContentNav({ active }: { active: ContentTabKey }) {
  return (
    <nav aria-label="Bagian konten" className="flex flex-wrap gap-2 border-b border-line pb-4">
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = tab.key === active;
        if (!tab.ready) {
          return (
            <span
              key={tab.key}
              aria-disabled="true"
              className="inline-flex items-center gap-2 rounded-md border border-line/70 bg-ivory/50 px-3.5 py-2 text-sm text-slate/70"
            >
              <Icon aria-hidden className="size-4" />
              <span>{tab.label}</span>
              <span className="rounded bg-line/60 px-1.5 py-0.5 text-[10px] font-medium uppercase">
                Segera
              </span>
            </span>
          );
        }

        return (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-sm font-medium transition-colors",
              isActive
                ? "border-navy-900 bg-navy-900 text-ivory"
                : "border-line bg-white text-charcoal hover:border-gold-500 hover:bg-ivory/60",
            )}
          >
            <Icon aria-hidden className="size-4" />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
