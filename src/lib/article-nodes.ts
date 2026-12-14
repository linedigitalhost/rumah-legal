// Utilitas murni dokumen Tiptap (tanpa dependensi CJS luar agar bundel seed ESM berjalan bersih).

export type TiptapMark = {
  type: string;
  attrs?: Record<string, unknown>;
};

export type TiptapNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
  marks?: TiptapMark[];
  text?: string;
};

export type TiptapDoc = {
  type: "doc";
  content: TiptapNode[];
};

export const EMPTY_TIPTAP_DOC: TiptapDoc = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function isControlFree(value: string): boolean {
  return !/[\u0000-\u001f\u007f]/.test(value);
}

/** Validasi URL tautan agar skema berbahaya (javascript:, data:, vbscript:) selalu ditolak. */
export function sanitizeLinkHref(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2000 || !isControlFree(trimmed)) return null;

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  if (trimmed.startsWith("#")) return trimmed;

  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === "http:" ||
      parsed.protocol === "https:" ||
      parsed.protocol === "mailto:"
    ) {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Gambar isi hanya boleh dari unggahan sendiri (`/api/files/<id>`). Gambar situs lain
 * diblokir CSP (`img-src 'self'`) dan membocorkan alamat pengunjung.
 */
export function sanitizeImageSrc(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return /^\/api\/files\/[a-zA-Z0-9_-]{4,64}$/.test(trimmed) ? trimmed : null;
}

/** Penanda draf yang belum diperiksa; artikel yang masih memuatnya tidak boleh terbit. */
export function hasUnverifiedMarker(text: string): boolean {
  return /\[\s*perlu verifikasi/i.test(text);
}

function applyMarks(escapedText: string, marks: TiptapMark[] | undefined): string {
  if (!marks || marks.length === 0) return escapedText;
  let result = escapedText;
  for (const mark of marks) {
    switch (mark.type) {
      case "bold":
        result = `<strong>${result}</strong>`;
        break;
      case "italic":
        result = `<em>${result}</em>`;
        break;
      case "strike":
        result = `<s>${result}</s>`;
        break;
      case "code":
        result = `<code>${result}</code>`;
        break;
      case "link": {
        const href = sanitizeLinkHref(mark.attrs?.href);
        if (href) {
          const isExternal = href.startsWith("http://") || href.startsWith("https://");
          const rel = isExternal ? ' target="_blank" rel="noopener noreferrer"' : "";
          result = `<a href="${escapeHtml(href)}"${rel}>${result}</a>`;
        }
        break;
      }
      default:
        break;
    }
  }
  return result;
}

export function renderTiptapNodesHtml(node: TiptapNode): string {
  const children = () => (node.content ?? []).map(renderTiptapNodesHtml).join("");

  switch (node.type) {
    case "doc":
      return children();
    case "paragraph":
      return `<p>${children()}</p>`;
    case "heading": {
      const rawLevel = Number(node.attrs?.level);
      const level = rawLevel === 3 ? 3 : rawLevel === 4 ? 4 : 2;
      return `<h${level}>${children()}</h${level}>`;
    }
    case "bulletList":
      return `<ul>${children()}</ul>`;
    case "orderedList":
      return `<ol>${children()}</ol>`;
    case "listItem":
      return `<li>${children()}</li>`;
    case "blockquote":
      return `<blockquote>${children()}</blockquote>`;
    case "codeBlock":
      return `<pre><code>${children()}</code></pre>`;
    case "horizontalRule":
      return "<hr />";
    case "hardBreak":
      return "<br />";
    case "text":
      return applyMarks(escapeHtml(node.text ?? ""), node.marks);
    case "image": {
      const src = sanitizeImageSrc(node.attrs?.src);
      if (!src) return "";
      const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt.trim().slice(0, 200) : "";
      const title =
        typeof node.attrs?.title === "string" ? node.attrs.title.trim().slice(0, 200) : "";
      const titleAttr = title ? ` title="${escapeHtml(title)}"` : "";
      return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}"${titleAttr} loading="lazy" decoding="async" />`;
    }
    default:
      return "";
  }
}

/** Mengambil teks polos dari Tiptap JSON untuk validasi panjang isi & ringkasan otomatis. */
export function extractArticlePlainText(doc: TiptapDoc): string {
  const chunks: string[] = [];

  function walk(node: TiptapNode) {
    if (node.type === "text" && node.text) {
      chunks.push(node.text);
    } else if (node.type === "hardBreak") {
      chunks.push(" ");
    }
    if (node.content) {
      for (const child of node.content) {
        walk(child);
      }
      if (
        node.type === "paragraph" ||
        node.type === "heading" ||
        node.type === "listItem" ||
        node.type === "blockquote"
      ) {
        chunks.push(" ");
      }
    }
  }

  walk(doc);
  return chunks.join("").replace(/\s+/g, " ").trim();
}
