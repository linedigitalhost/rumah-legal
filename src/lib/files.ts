// Pemeriksaan file unggahan (ADR 0004). Jenis file ditentukan dari ISI file, bukan dari nama
// atau Content-Type kiriman browser, karena keduanya bisa dipalsukan.

/** Batas atas mutlak; harus lebih kecil dari batas body di next.config.ts. */
export const UPLOAD_HARD_LIMIT_MB = 10;

export function uploadLimitBytes(setting: string | undefined): number {
  const mb = Number(setting);
  const valid = Number.isFinite(mb) && mb > 0 ? Math.min(mb, UPLOAD_HARD_LIMIT_MB) : null;
  return Math.floor((valid ?? UPLOAD_HARD_LIMIT_MB) * 1024 * 1024);
}

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const EXTENSIONS = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  [DOCX]: "docx",
} as const;

export type DocumentMime = keyof typeof EXTENSIONS;

export const extensionFor = (mime: DocumentMime) => EXTENSIONS[mime];

const startsWith = (data: Uint8Array, signature: number[]) =>
  signature.every((byte, i) => data[i] === byte);

export function detectDocumentMime(data: Uint8Array): DocumentMime | null {
  if (startsWith(data, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf"; // %PDF-
  if (startsWith(data, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(data, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  // DOCX = arsip ZIP berisi word/document.xml. Nama entri ZIP tidak dikompresi.
  if (startsWith(data, [0x50, 0x4b, 0x03, 0x04])) {
    const zip = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    const isWord = zip.includes("[Content_Types].xml") && zip.includes("word/document.xml");
    // Makro (docm berganti nama) ditolak.
    return isWord && !zip.includes("vbaProject.bin") ? DOCX : null;
  }
  return null;
}

/** Nama untuk ditampilkan/diunduh: tanpa folder dan karakter kontrol, ekstensi sesuai isi. */
export function safeFileName(name: string, mime: DocumentMime): string {
  const base = (name.split(/[\\/]/).pop() ?? "")
    // Kontrol, pembalik arah teks (mis. U+202E), dan karakter yang dilarang sistem berkas.
    .replace(/[\p{Cc}\p{Cf}<>:"|?*]/gu, "")
    .replace(/\.[^.]*$/, "")
    .replace(/^\.+/, "")
    .trim()
    .slice(0, 120);
  return `${base || "dokumen"}.${extensionFor(mime)}`;
}

export function detectRasterImageMime(data: Uint8Array): "image/jpeg" | "image/png" | null {
  if (startsWith(data, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(data, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  return null;
}

/** Mengubah nama gambar publik agar bersih, aman, dan berekstensi `.webp`. */
export function safeWebpFileName(name: string): string {
  const base = (name.split(/[\\/]/).pop() ?? "")
    .replace(/[\p{Cc}\p{Cf}<>:"|?*]/gu, "")
    .replace(/\.[^.]*$/, "")
    .replace(/^\.+/, "")
    .trim()
    .slice(0, 120);
  return `${base || "gambar"}.webp`;
}

/** Header Content-Disposition; selalu "attachment" agar file tidak dibuka di origin aplikasi. */
export function attachmentDisposition(name: string): string {
  const ascii = name.replace(/[^\x20-\x7e]|["\\]/g, "_");
  const encoded = encodeURIComponent(name).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

/** Header Content-Disposition "inline" khusus gambar WebP publik. */
export function inlineImageDisposition(name: string): string {
  const ascii = name.replace(/[^\x20-\x7e]|["\\]/g, "_");
  const encoded = encodeURIComponent(name).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `inline; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

export const THUMBNAIL_WIDTH = 640;

/** Kunci versi kecil, disimpan di samping gambar aslinya. */
export function thumbnailKey(storageKey: string): string {
  return storageKey.replace(/\.webp$/, `-w${THUMBNAIL_WIDTH}.webp`);
}

export function publicImageUrl(fileId: string, size: "full" | "thumb" = "full"): string {
  return size === "thumb" ? `/api/files/${fileId}?w=${THUMBNAIL_WIDTH}` : `/api/files/${fileId}`;
}
