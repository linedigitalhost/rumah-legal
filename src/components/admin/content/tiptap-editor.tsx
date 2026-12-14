"use client";

import Image from "@tiptap/extension-image";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Code,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  Link2Off,
  List,
  ListOrdered,
  Loader2,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Undo2,
} from "lucide-react";
import { type ChangeEvent, useRef, useState, useTransition } from "react";

import { uploadPublicImageAction } from "@/app/(admin)/admin/konten/actions";
import { FileSizeInput } from "@/components/shared/file-size-input";
import { EMPTY_TIPTAP_DOC, sanitizeLinkHref, type TiptapDoc } from "@/lib/article-content";
import { cn } from "@/lib/utils";

function ToolbarButton({
  active,
  disabled,
  onClick,
  label,
  children,
}: {
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded border text-sm transition-colors disabled:opacity-40",
        active
          ? "border-navy-900 bg-navy-900 text-ivory"
          : "border-transparent text-charcoal hover:border-line hover:bg-ivory",
      )}
    >
      {children}
    </button>
  );
}

export function TiptapEditor({
  name,
  initialDoc,
  error,
}: {
  name: string;
  initialDoc: TiptapDoc;
  error?: string;
}) {
  const [serialized, setSerialized] = useState<string>(() =>
    JSON.stringify(initialDoc ?? EMPTY_TIPTAP_DOC),
  );
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const [imagePending, startImageTransition] = useTransition();
  const [imageError, setImageError] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    // Tiptap 3 tidak merender ulang saat kursor berpindah; tanpa ini status tombol basi.
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: {
          openOnClick: false,
          HTMLAttributes: {
            rel: "noopener noreferrer",
          },
        },
      }),
      Image.configure({
        inline: false,
        allowBase64: false,
      }),
    ],
    content: initialDoc ?? EMPTY_TIPTAP_DOC,
    editorProps: {
      attributes: {
        class:
          "min-h-[320px] max-w-none px-4 py-4 text-[15px] leading-relaxed text-charcoal focus:outline-none [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-navy-900 [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:font-serif [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-navy-900 [&_p]:my-3 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:my-4 [&_blockquote]:border-l-2 [&_blockquote]:border-gold-500 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-slate [&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-navy-900 [&_pre]:p-3 [&_pre]:text-xs [&_pre]:text-ivory [&_code]:rounded [&_code]:bg-ivory [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_a]:text-navy-700 [&_a]:underline [&_img]:my-4 [&_img]:max-h-96 [&_img]:rounded-md [&_img]:border [&_img]:border-line [&_hr]:my-6 [&_hr]:border-line",
        "aria-label": "Isi Artikel",
      },
    },
    onUpdate({ editor: current }) {
      setSerialized(JSON.stringify(current.getJSON()));
    },
  });

  function applyLink() {
    if (!editor) return;
    const clean = sanitizeLinkHref(linkUrl);
    if (!clean) {
      setLinkError("URL tautan tidak valid. Gunakan https://, mailto:, atau jalur /.");
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: clean }).run();
    setLinkError(null);
    setLinkUrl("");
    setLinkOpen(false);
  }

  function handleInlineImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !editor) return;
    setImageError(null);

    const payload = new FormData();
    payload.set("file", file);

    startImageTransition(async () => {
      const result = await uploadPublicImageAction(payload);
      if (imageInputRef.current) imageInputRef.current.value = "";
      if (!result.ok) {
        setImageError(result.error);
        return;
      }
      const altText = window.prompt("Teks alternatif gambar (opsional, untuk aksesibilitas):", "");
      editor
        .chain()
        .focus()
        .setImage({
          src: result.url,
          alt: (altText ?? "").trim() || result.originalName.replace(/\.webp$/i, ""),
        })
        .run();
      setSerialized(JSON.stringify(editor.getJSON()));
    });
  }

  return (
    <div className="space-y-2">
      <input type="hidden" name={name} value={serialized} />

      <div
        className={cn(
          "overflow-hidden rounded-lg border bg-white",
          error ? "border-danger" : "border-line",
        )}
      >
        <div
          role="toolbar"
          aria-label="Alat pemformatan artikel"
          className="flex flex-wrap items-center gap-1 border-b border-line bg-ivory/60 px-2.5 py-2"
        >
          <ToolbarButton
            label="Judul Bagian (H2)"
            active={editor?.isActive("heading", { level: 2 })}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
          >
            <Heading2 className="size-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Subjudul (H3)"
            active={editor?.isActive("heading", { level: 3 })}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
          >
            <Heading3 className="size-4" />
          </ToolbarButton>

          <span aria-hidden className="mx-1 h-5 w-px bg-line" />

          <ToolbarButton
            label="Tebal"
            active={editor?.isActive("bold")}
            onClick={() => editor?.chain().focus().toggleBold().run()}
          >
            <Bold className="size-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Miring"
            active={editor?.isActive("italic")}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
          >
            <Italic className="size-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Coret"
            active={editor?.isActive("strike")}
            onClick={() => editor?.chain().focus().toggleStrike().run()}
          >
            <Strikethrough className="size-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Kode"
            active={editor?.isActive("code")}
            onClick={() => editor?.chain().focus().toggleCode().run()}
          >
            <Code className="size-4" />
          </ToolbarButton>

          <span aria-hidden className="mx-1 h-5 w-px bg-line" />

          <ToolbarButton
            label="Daftar Poin"
            active={editor?.isActive("bulletList")}
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
          >
            <List className="size-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Daftar Bernomor"
            active={editor?.isActive("orderedList")}
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered className="size-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Kutipan"
            active={editor?.isActive("blockquote")}
            onClick={() => editor?.chain().focus().toggleBlockquote().run()}
          >
            <Quote className="size-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Garis Pemisah"
            onClick={() => editor?.chain().focus().setHorizontalRule().run()}
          >
            <Minus className="size-4" />
          </ToolbarButton>

          <span aria-hidden className="mx-1 h-5 w-px bg-line" />

          <ToolbarButton
            label="Sisipkan Tautan"
            active={editor?.isActive("link") || linkOpen}
            onClick={() => {
              setLinkError(null);
              setLinkUrl((editor?.getAttributes("link").href as string | undefined) ?? "");
              setLinkOpen((prev) => !prev);
            }}
          >
            <Link2 className="size-4" />
          </ToolbarButton>
          {editor?.isActive("link") && (
            <ToolbarButton
              label="Hapus Tautan"
              onClick={() => editor?.chain().focus().unsetLink().run()}
            >
              <Link2Off className="size-4" />
            </ToolbarButton>
          )}

          <label
            title="Sisipkan Gambar (JPG/PNG)"
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded border border-line bg-white px-2.5 text-xs font-medium text-navy-900 transition-colors hover:border-gold-500"
          >
            {imagePending ? (
              <Loader2 aria-hidden className="size-3.5 animate-spin" />
            ) : (
              <ImagePlus aria-hidden className="size-3.5 text-gold-700" />
            )}
            <span>Gambar</span>
            <FileSizeInput
              ref={imageInputRef}
              accept="image/jpeg,image/png"
              disabled={imagePending || !editor}
              onChange={handleInlineImage}
              className="sr-only"
            />
          </label>

          <span aria-hidden className="mx-1 h-5 w-px bg-line" />

          <ToolbarButton
            label="Urungkan"
            disabled={!editor?.can().undo()}
            onClick={() => editor?.chain().focus().undo().run()}
          >
            <Undo2 className="size-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Ulangi"
            disabled={!editor?.can().redo()}
            onClick={() => editor?.chain().focus().redo().run()}
          >
            <Redo2 className="size-4" />
          </ToolbarButton>
        </div>

        {linkOpen && (
          <div className="flex flex-wrap items-center gap-2 border-b border-line bg-white px-3 py-2.5">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://... atau /layanan/pendirian-pt"
              className="min-w-56 flex-1 rounded border border-line px-2.5 py-1.5 text-xs focus:border-gold-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={applyLink}
              className="rounded bg-navy-900 px-3 py-1.5 text-xs font-medium text-ivory hover:bg-navy-700"
            >
              Pasang Tautan
            </button>
            <button
              type="button"
              onClick={() => setLinkOpen(false)}
              className="rounded border border-line px-2.5 py-1.5 text-xs text-slate hover:bg-ivory"
            >
              Batal
            </button>
            {linkError && <p className="w-full text-xs text-danger">{linkError}</p>}
          </div>
        )}

        <EditorContent editor={editor} />
      </div>

      {imageError && (
        <p role="alert" className="text-xs text-danger">
          {imageError}
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
