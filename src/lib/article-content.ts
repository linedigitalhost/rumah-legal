import sanitizeHtml from "sanitize-html";

import {
  renderTiptapNodesHtml,
  type TiptapDoc,
  type TiptapMark,
  type TiptapNode,
} from "@/lib/article-nodes";

export {
  EMPTY_TIPTAP_DOC,
  extractArticlePlainText,
  sanitizeImageSrc,
  sanitizeLinkHref,
  type TiptapDoc,
  type TiptapMark,
  type TiptapNode,
} from "@/lib/article-nodes";

// Utilitas isi artikel (Tiptap JSON -> HTML tersanitasi & teks polos).
// Dipakai di server sebelum menyimpan `contentJson` + `contentHtml` ke database
// sehingga HTML dari sisi klien tidak pernah dipercaya langsung (pertahanan XSS).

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

/** Merender Tiptap JSON di server lalu membersihkannya melalui allowlist sanitize-html. */
export function renderArticleHtml(doc: TiptapDoc): string {
  const rawHtml = renderTiptapNodesHtml(doc);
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
