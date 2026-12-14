import { cn } from "@/lib/utils";

/** Judul seksi: label kecil emas, judul serif, garis emas, ringkasan. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  tone = "dark",
  id,
  className,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
  align?: "left" | "center";
  /** dark = latar terang; light = latar navy */
  tone?: "dark" | "light";
  id?: string;
  className?: string;
}) {
  const center = align === "center";
  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center", className)}>
      <span className={cn("eyebrow", tone === "light" && "text-gold-300")}>{eyebrow}</span>
      <h2
        id={id}
        className={cn(
          "mt-3 text-3xl md:text-4xl",
          tone === "light" ? "text-white" : "text-navy-900",
        )}
      >
        {title}
      </h2>
      <span className={cn("my-5 gold-rule", center && "mx-auto")} />
      {description && (
        <p
          className={cn(
            "text-lg leading-relaxed",
            tone === "light" ? "text-navy-200" : "text-slate",
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
