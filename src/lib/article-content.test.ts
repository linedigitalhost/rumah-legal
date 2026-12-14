import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  extractArticlePlainText,
  parseTiptapDoc,
  renderArticleHtml,
  sanitizeImageSrc,
  sanitizeLinkHref,
} from "./article-content";

describe("sanitasi isi artikel Tiptap", () => {
  it("merender format standar dan menurunkan h1 menjadi h2", () => {
    const doc = parseTiptapDoc({
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Subjudul" }] },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Lihat " },
            {
              type: "text",
              text: "halaman resmi",
              marks: [{ type: "link", attrs: { href: "https://rumahlegal.id/layanan" } }],
            },
          ],
        },
        {
          type: "image",
          attrs: { src: "/api/files/clxyz12345", alt: "Ilustrasi pendirian PT" },
        },
      ],
    });
    assert.ok(doc);
    const html = renderArticleHtml(doc);
    assert.ok(html.includes("<h2>Subjudul</h2>"));
    assert.ok(html.includes('href="https://rumahlegal.id/layanan"'));
    assert.ok(html.includes('rel="noopener noreferrer"'));
    assert.ok(html.includes('src="/api/files/clxyz12345"'));
    assert.equal(extractArticlePlainText(doc), "Subjudul Lihat halaman resmi");
  });

  it("menetralkan payload XSS pada teks, tautan, gambar, dan node palsu", () => {
    const doc = parseTiptapDoc({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: '<script>alert("xss")</script><img src=x onerror=alert(1)>' },
            {
              type: "text",
              text: "Klik ini",
              marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
            },
            {
              type: "text",
              text: "Data link",
              marks: [
                { type: "link", attrs: { href: "data:text/html,<script>alert(1)</script>" } },
              ],
            },
          ],
        },
        {
          type: "image",
          attrs: { src: "/api/files/abc_12345", alt: '" onerror="alert(1)' },
        },
        {
          type: "image",
          attrs: { src: "javascript:alert(1)", alt: "bad" },
        },
        {
          type: "image",
          attrs: { src: "data:image/svg+xml,<svg onload=alert(1)/>", alt: "svg" },
        },
        {
          type: "script",
          content: [{ type: "text", text: "alert(1)" }],
        },
      ],
    });
    assert.ok(doc);
    const html = renderArticleHtml(doc);
    assert.ok(!html.includes("<script>"));
    assert.ok(!html.includes("<img src=x"));
    assert.ok(!html.toLowerCase().includes("javascript:"));
    assert.ok(!html.toLowerCase().includes("data:image/svg+xml"));
    // Kutip pada alt tetap di-escape sebagai &quot; sehingga tidak pernah membuka atribut onerror=
    assert.ok(html.includes('alt="&quot; onerror=&quot;alert(1)"'));
    assert.ok(html.includes("&lt;script&gt;"));
    assert.ok(html.includes("Klik iniData link"));
  });

  it("validasi URL tautan dan gambar bekerja sesuai allowlist", () => {
    assert.equal(sanitizeLinkHref("/kontak"), "/kontak");
    assert.equal(sanitizeLinkHref("mailto:halo@rumahlegal.id"), "mailto:halo@rumahlegal.id");
    assert.equal(sanitizeLinkHref("//evil.com"), null);
    assert.equal(sanitizeLinkHref("javascript:void(0)"), null);
    assert.equal(sanitizeImageSrc("/api/files/abc_12345"), "/api/files/abc_12345");
    assert.equal(sanitizeImageSrc("http://insecure.example/a.png"), null);
    assert.equal(sanitizeImageSrc("https://lain.example/a.png"), null);
    assert.equal(sanitizeImageSrc("data:image/png;base64,AAAA"), null);
  });
});
