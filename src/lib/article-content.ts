import sanitizeHtml from "sanitize-html";

// Utilitas isi artikel (Tiptap JSON -> HTML tersanitasi & teks polos).
// Dipakai di server sebelum menyimpan `contentJson` + `contentHtml` ke database
// sehingga HTML dari sisi klien tidak pernah dipercaya langsung (pertahanan XSS).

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

const MAX_NODES = 2000;
const MAX_DEPTH = 20;

const ALLOWED_TAGS = [
  "p",
  "h2",
  "h3",
  "h4",
  "ul",
  "ol",
  "li",
  "blockquote",
  "pre",
  "code",
  "hr",
  "br",
  "strong",
  "em",
  "s",
  "a",
  "img",
];

function escapeHtml(text: string): string {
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

/** Validasi URL gambar: utamakan `/api/files/<id>` atau `https://...` yang aman. */
export function sanitizeImageSrc(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500 || !isControlFree(trimmed)) return null;

  if (/^\/api\/files\/[a-zA-Z0-9_-]{4,64}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normalizeNode(raw: unknown, state: { count: number }, depth: number): TiptapNode | null {
  if (depth > MAX_DEPTH || !isPlainObject(raw)) return null;
  if (typeof raw.type !== "string" || !raw.type) return null;
  state.count += 1;
  if (state.count > MAX_NODES) {
    throw new Error("Isi artikel terlalu kompleks atau panjang.");
  }

  const node: TiptapNode = { type: raw.type };
  if (isPlainObject(raw.attrs)) {
    node.attrs = raw.attrs;
  }
  if (typeof raw.text === "string") {
    node.text = raw.text;
  }
  if (Array.isArray(raw.marks)) {
    const marks: TiptapMark[] = [];
    for (const m of raw.marks) {
      if (isPlainObject(m) && typeof m.type === "string") {
        marks.push({
          type: m.type,
          ...(isPlainObject(m.attrs) ? { attrs: m.attrs } : {}),
        });
      }
    }
    if (marks.length > 0) node.marks = marks;
  }
  if (Array.isArray(raw.content)) {
    const children: TiptapNode[] = [];
    for (const child of raw.content) {
      const normalized = normalizeNode(child, state, depth + 1);
      if (normalized) children.push(normalized);
    }
    if (children.length > 0) node.content = children;
  }
  return node;
}

/** Mengurai input string JSON atau objek ke struktur dokumen Tiptap yang tervalidasi. */
export function parseTiptapDoc(input: unknown): TiptapDoc | null {
  let raw: unknown = input;
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) return null;
    try {
      raw = JSON.parse(trimmed) as unknown;
    } catch {
      return null;
    }
  }

  if (!isPlainObject(raw) || raw.type !== "doc") return null;
  const state = { count: 0 };
  const rawContent = Array.isArray(raw.content) ? raw.content : [];
  const content: TiptapNode[] = [];
  for (const child of rawContent) {
    const normalized = normalizeNode(child, state, 1);
    if (normalized) content.push(normalized);
  }
  return { type: "doc", content };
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
        // Mark tak dikenal diabaikan.
        break;
    }
  }
  return result;
}

function renderNode(node: TiptapNode): string {
  const children = () => (node.content ?? []).map(renderNode).join("");

  switch (node.type) {
    case "doc":
      return children();
    case "paragraph":
      return `<p>${children()}</p>`;
    case "heading": {
      const rawLevel = Number(node.attrs?.level);
      // Turunkan h1 menjadi h2 agar halaman artikel publik selalu punya tepat satu <h1> judul.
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
      return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}"${titleAttr} />`;
    }
    default:
      // Node tak dikenal tidak dirender agar struktur berbahaya tidak lolos.
      return "";
  }
}

/** Merender Tiptap JSON di server lalu membersihkannya melalui allowlist sanitize-html. */
export function renderArticleHtml(doc: TiptapDoc): string {
  const rawHtml = renderNode(doc);
  return sanitizeHtml(rawHtml, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "title"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: {
      img: ["https"],
    },
    allowProtocolRelative: false,
    disallowedTagsMode: "discard",
  });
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
