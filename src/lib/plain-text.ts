/** Membuang penanda markdown sederhana (yang didukung SafeMarkdown) untuk metadata & JSON-LD. */
export function stripMarkdown(text: string): string {
  return text
    .replace(/^\s*(#{2,3}|[-*])\s+/gm, "")
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}
