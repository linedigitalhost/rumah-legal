"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import {
  createFaqAction,
  deleteFaqAction,
  updateFaqAction,
} from "@/app/(admin)/admin/konten/cms-actions";
import {
  FieldShell,
  fieldInputClass,
  SaveButton,
  ServiceNotice,
} from "@/components/admin/services/service-fields";
import { usePreservedActionState } from "@/components/admin/use-preserved-action";
import { Button } from "@/components/ui/button";
import { CONTENT_LIMITS } from "@/lib/validation/content";
import { idleServiceForm } from "@/lib/validation/service";

export type FaqCategoryOption = { id: string; name: string };
export type FaqRow = {
  id: string;
  question: string;
  answer: string;
  categoryId: string | null;
  sortOrder: number;
  isActive: boolean;
};

export function CreateFaqForm({ categories }: { categories: FaqCategoryOption[] }) {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    createFaqAction,
    idleServiceForm,
  );
  const [categoryId, setCategoryId] = useState("");

  const err = state.errors ?? {};
  const v = state.values ?? {};

  return (
    <form
      key={state.savedAt ?? "create-faq"}
      action={action}
      onSubmit={onSubmit}
      noValidate
      className="space-y-4 rounded-lg border border-line bg-white p-6"
    >
      <div>
        <h2 className="font-serif text-xl text-navy-900">Tambah Pertanyaan FAQ</h2>
        <p className="mt-1 text-xs text-slate">
          Jawaban mendukung format markdown sederhana (paragraf, daftar `- `, dan **tebal**). HTML
          mentah tidak dieksekusi.
        </p>
      </div>

      <ServiceNotice state={state} />

      <FieldShell id="new-faq-q" label="Pertanyaan" required error={err.question}>
        <input
          id="new-faq-q"
          name="question"
          type="text"
          required
          maxLength={CONTENT_LIMITS.faqQuestionMax}
          defaultValue={v.question ?? ""}
          className={fieldInputClass}
        />
      </FieldShell>

      <FieldShell
        id="new-faq-a"
        label="Jawaban (Markdown)"
        required
        hint="Pisahkan paragraf dengan baris kosong, awali poin dengan tanda hubung (- )."
        error={err.answer}
      >
        <textarea
          id="new-faq-a"
          name="answer"
          rows={4}
          required
          maxLength={CONTENT_LIMITS.faqAnswerMax}
          defaultValue={v.answer ?? ""}
          className={fieldInputClass}
        />
      </FieldShell>

      <div className="grid gap-4 md:grid-cols-3 md:items-end">
        <FieldShell id="new-faq-cat" label="Kategori Layanan (Opsional)" error={err.categoryId}>
          <select
            id="new-faq-cat"
            name="categoryId"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className={fieldInputClass}
          >
            <option value="">Umum</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </FieldShell>

        <FieldShell id="new-faq-sort" label="Urutan Tampil" error={err.sortOrder}>
          <input
            id="new-faq-sort"
            name="sortOrder"
            type="number"
            min={0}
            max={CONTENT_LIMITS.sortOrderMax}
            defaultValue={v.sortOrder ?? "0"}
            className={`${fieldInputClass} tabular-nums`}
          />
        </FieldShell>

        <label className="flex items-center gap-2.5 pb-2.5 text-sm">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={v.isActive ? v.isActive === "on" : true}
            className="size-4 accent-navy-900"
          />
          <span className="font-medium text-charcoal">Aktif di /faq</span>
        </label>
      </div>

      <SaveButton pending={pending}>Tambah FAQ</SaveButton>
    </form>
  );
}

export function EditFaqCard({ faq, categories }: { faq: FaqRow; categories: FaqCategoryOption[] }) {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    updateFaqAction.bind(null, faq.id),
    idleServiceForm,
  );
  const [categoryId, setCategoryId] = useState(faq.categoryId ?? "");
  const [deleting, startDelete] = useTransition();
  const [delError, setDelError] = useState<string | null>(null);

  const err = state.errors ?? {};
  const v = state.values ?? {};
  const activeChecked = v.isActive !== undefined ? v.isActive === "on" : faq.isActive;

  return (
    <form
      action={action}
      onSubmit={onSubmit}
      noValidate
      className="space-y-4 rounded-lg border border-line bg-white p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-navy-900">{faq.question}</span>
        <span className="text-xs text-slate">
          {faq.isActive ? "Aktif di /faq" : "Nonaktif (tersembunyi)"}
        </span>
      </div>

      <ServiceNotice state={state} />
      {delError && (
        <p role="alert" className="text-xs text-danger">
          {delError}
        </p>
      )}

      <FieldShell id={`faq-q-${faq.id}`} label="Pertanyaan" required error={err.question}>
        <input
          id={`faq-q-${faq.id}`}
          name="question"
          type="text"
          required
          maxLength={CONTENT_LIMITS.faqQuestionMax}
          defaultValue={v.question ?? faq.question}
          className={fieldInputClass}
        />
      </FieldShell>

      <FieldShell id={`faq-a-${faq.id}`} label="Jawaban (Markdown)" required error={err.answer}>
        <textarea
          id={`faq-a-${faq.id}`}
          name="answer"
          rows={4}
          required
          maxLength={CONTENT_LIMITS.faqAnswerMax}
          defaultValue={v.answer ?? faq.answer}
          className={fieldInputClass}
        />
      </FieldShell>

      <div className="grid gap-4 md:grid-cols-3 md:items-end">
        <FieldShell
          id={`faq-cat-${faq.id}`}
          label="Kategori Layanan (Opsional)"
          error={err.categoryId}
        >
          <select
            id={`faq-cat-${faq.id}`}
            name="categoryId"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className={fieldInputClass}
          >
            <option value="">Umum</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </FieldShell>

        <FieldShell id={`faq-sort-${faq.id}`} label="Urutan Tampil" error={err.sortOrder}>
          <input
            id={`faq-sort-${faq.id}`}
            name="sortOrder"
            type="number"
            min={0}
            max={CONTENT_LIMITS.sortOrderMax}
            defaultValue={v.sortOrder ?? String(faq.sortOrder)}
            className={`${fieldInputClass} tabular-nums`}
          />
        </FieldShell>

        <label className="flex items-center gap-2.5 pb-2.5 text-sm">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={activeChecked}
            className="size-4 accent-navy-900"
          />
          <span className="font-medium text-charcoal">Aktif di /faq</span>
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <Button
          type="button"
          variant="destructive"
          size="sm"
          disabled={deleting}
          onClick={() => {
            setDelError(null);
            startDelete(async () => {
              const res = await deleteFaqAction(faq.id);
              if (!res.ok) setDelError(res.message ?? "Gagal menghapus FAQ.");
            });
          }}
        >
          <Trash2 aria-hidden className="size-3.5" />
          Hapus FAQ
        </Button>

        <SaveButton pending={pending} variant="outline-navy">
          Simpan Perubahan
        </SaveButton>
      </div>
    </form>
  );
}
