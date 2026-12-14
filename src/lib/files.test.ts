import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  attachmentDisposition,
  detectDocumentMime,
  detectRasterImageMime,
  inlineImageDisposition,
  safeFileName,
  safeWebpFileName,
  uploadLimitBytes,
} from "./files";

const bytes = (text: string) => new TextEncoder().encode(text);
const zip = (...names: string[]) => Uint8Array.from([0x50, 0x4b, 3, 4, ...bytes(names.join("|"))]);
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

describe("jenis file dari isi", () => {
  it("mengenali format yang diizinkan", () => {
    assert.equal(detectDocumentMime(bytes("%PDF-1.7")), "application/pdf");
    assert.equal(detectDocumentMime(Uint8Array.of(0xff, 0xd8, 0xff, 0xe0)), "image/jpeg");
    assert.equal(
      detectDocumentMime(Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)),
      "image/png",
    );
    assert.equal(detectDocumentMime(zip("[Content_Types].xml", "word/document.xml")), DOCX);
  });

  it("menolak HTML, ZIP biasa, dan dokumen bermakro", () => {
    assert.equal(detectDocumentMime(bytes("<html><script>alert(1)</script>")), null);
    assert.equal(detectDocumentMime(zip("foto.jpg")), null);
    assert.equal(
      detectDocumentMime(zip("[Content_Types].xml", "word/document.xml", "word/vbaProject.bin")),
      null,
    );
  });
});

describe("nama file", () => {
  it("membuang folder, karakter pembalik teks, dan ekstensi palsu", () => {
    assert.equal(safeFileName("../../etc/passwd", "application/pdf"), "passwd.pdf");
    assert.equal(safeFileName("faktur\u202Efdp.exe", "application/pdf"), "fakturfdp.pdf");
    assert.equal(safeFileName("KTP Budi.PDF.html", "image/png"), "KTP Budi.PDF.png");
    assert.equal(safeFileName(".htaccess", "application/pdf"), "dokumen.pdf");
  });

  it("header unduhan tidak bisa disisipi", () => {
    assert.equal(
      attachmentDisposition('a"b é.pdf'),
      "attachment; filename=\"a_b _.pdf\"; filename*=UTF-8''a%22b%20%C3%A9.pdf",
    );
  });
});

describe("batas ukuran", () => {
  it("tidak bisa melebihi 10 MB", () => {
    assert.equal(uploadLimitBytes(undefined), 10 * 1024 * 1024);
    assert.equal(uploadLimitBytes("2"), 2 * 1024 * 1024);
    assert.equal(uploadLimitBytes("500"), 10 * 1024 * 1024);
    assert.equal(uploadLimitBytes("abc"), 10 * 1024 * 1024);
  });
});

describe("gambar publik (JPG/PNG -> WebP)", () => {
  it("hanya mengizinkan JPG dan PNG, menolak SVG, PDF, HTML, DOCX", () => {
    assert.equal(detectRasterImageMime(Uint8Array.of(0xff, 0xd8, 0xff, 0xe0)), "image/jpeg");
    assert.equal(
      detectRasterImageMime(Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)),
      "image/png",
    );
    assert.equal(
      detectRasterImageMime(bytes('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>')),
      null,
    );
    assert.equal(detectRasterImageMime(bytes("%PDF-1.7")), null);
    assert.equal(detectRasterImageMime(bytes("<html><script>alert(1)</script>")), null);
    assert.equal(detectRasterImageMime(zip("[Content_Types].xml", "word/document.xml")), null);
  });

  it("membersihkan nama file dan header inline untuk WebP", () => {
    assert.equal(safeWebpFileName("../../foto\u202E.PNG.svg"), "foto.PNG.webp");
    assert.equal(safeWebpFileName(".hidden"), "gambar.webp");
    assert.equal(
      inlineImageDisposition("sampul-artikel.webp"),
      "inline; filename=\"sampul-artikel.webp\"; filename*=UTF-8''sampul-artikel.webp",
    );
  });
});
