"use client";

import { Building2 } from "lucide-react";
import { useState } from "react";

import { publicImageUrl } from "@/lib/files";
import { cn } from "@/lib/utils";

export type PropertyGallerySlide = {
  id: string;
  fileId: string;
  alt: string | null;
};

export function PropertyGalleryViewer({
  title,
  images,
}: {
  title: string;
  images: PropertyGallerySlide[];
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div className="flex aspect-16/10 w-full flex-col items-center justify-center rounded-lg border border-line bg-gradient-to-br from-navy-900 to-navy-700 p-8 text-center">
        <Building2 aria-hidden className="size-12 text-gold-300" />
        <p className="mt-3 font-serif text-sm tracking-wider text-gold-300 uppercase">
          Foto properti sedang disiapkan
        </p>
      </div>
    );
  }

  const active = images[selectedIndex] ?? images[0]!;

  return (
    <div className="space-y-3">
      <figure className="overflow-hidden rounded-lg border border-line bg-ivory/40">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={publicImageUrl(active.fileId, "thumb")}
          srcSet={`${publicImageUrl(active.fileId, "thumb")} 640w, ${publicImageUrl(active.fileId)} 1200w`}
          sizes="(max-width: 1024px) 100vw, 60vw"
          width={1200}
          height={750}
          fetchPriority={selectedIndex === 0 ? "high" : "auto"}
          decoding="async"
          alt={active.alt ?? title}
          className="aspect-16/10 w-full object-cover"
        />
        {active.alt && (
          <figcaption className="border-t border-line bg-white px-4 py-2 text-xs text-slate">
            {active.alt}
          </figcaption>
        )}
      </figure>

      {images.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Pilih foto galeri">
          {images.map((img, idx) => {
            const isActive = idx === selectedIndex;
            return (
              <button
                key={img.id}
                type="button"
                aria-pressed={isActive}
                aria-label={img.alt ?? `Foto properti ${idx + 1}`}
                onClick={() => setSelectedIndex(idx)}
                className={cn(
                  "overflow-hidden rounded-md border-2 transition-colors focus-visible:ring-3 focus-visible:ring-gold-500/50 focus-visible:outline-none",
                  isActive ? "border-gold-500" : "border-transparent opacity-75 hover:opacity-100",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={publicImageUrl(img.fileId, "thumb")}
                  width={96}
                  height={64}
                  loading="lazy"
                  decoding="async"
                  alt=""
                  className="h-16 w-24 object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
