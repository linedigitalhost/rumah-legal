"use client";

import { useState } from "react";

import {
  createArticleCategoryAction,
  updateArticleCategoryAction,
} from "@/app/(admin)/admin/konten/actions";
import {
  FieldShell,
  fieldInputClass,
  SaveButton,
  ServiceNotice,
} from "@/components/admin/services/service-fields";
import { usePreservedActionState } from "@/components/admin/use-preserved-action";
import { ARTICLE_LIMITS } from "@/lib/validation/article";
import { idleServiceForm, slugify } from "@/lib/validation/service";

export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  _count: { articles: number };
};

export function CreateArticleCategoryForm() {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    createArticleCategoryAction,
    idleServiceForm,
  );
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);

  const err = state.errors ?? {};
  const v = state.values ?? {};

  return (
    <form
      key={state.savedAt ?? "create-cat"}
      action={action}
      onSubmit={onSubmit}
      noValidate
      className="space-y-4 rounded-lg border border-line bg-white p-6"
    >
      <h2 className="font-serif text-xl text-navy-900">Tambah Kategori Artikel</h2>
      <ServiceNotice state={state} />

      <div className="grid gap-4 md:grid-cols-2">
        <FieldShell id="new-cat-name" label="Nama Kategori" required error={err.name}>
          <input
            id="new-cat-name"
            name="name"
            type="text"
            required
            maxLength={ARTICLE_LIMITS.categoryNameMax}
            value={v.name ?? name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slugEdited) setSlug(slugify(e.target.value));
            }}
            className={fieldInputClass}
          />
        </FieldShell>

        <FieldShell id="new-cat-slug" label="Slug URL" required error={err.slug}>
          <input
            id="new-cat-slug"
            name="slug"
            type="text"
            required
            maxLength={ARTICLE_LIMITS.slugMax}
            value={v.slug ?? slug}
            onChange={(e) => {
              setSlugEdited(true);
              setSlug(e.target.value.toLowerCase());
            }}
            className={`${fieldInputClass} font-mono`}
          />
        </FieldShell>
      </div>

      <SaveButton pending={pending}>Tambah Kategori</SaveButton>
    </form>
  );
}

export function EditArticleCategoryRow({ category }: { category: CategoryRow }) {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    updateArticleCategoryAction.bind(null, category.id),
    idleServiceForm,
  );
  const err = state.errors ?? {};
  const v = state.values ?? {};

  return (
    <form
      action={action}
      onSubmit={onSubmit}
      noValidate
      className="space-y-3 rounded-lg border border-line bg-white p-5"
    >
      <ServiceNotice state={state} />

      <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <FieldShell id={`cat-name-${category.id}`} label="Nama Kategori" required error={err.name}>
          <input
            id={`cat-name-${category.id}`}
            name="name"
            type="text"
            required
            maxLength={ARTICLE_LIMITS.categoryNameMax}
            defaultValue={v.name ?? category.name}
            className={fieldInputClass}
          />
        </FieldShell>

        <FieldShell id={`cat-slug-${category.id}`} label="Slug URL" required error={err.slug}>
          <input
            id={`cat-slug-${category.id}`}
            name="slug"
            type="text"
            required
            maxLength={ARTICLE_LIMITS.slugMax}
            defaultValue={v.slug ?? category.slug}
            className={`${fieldInputClass} font-mono`}
          />
        </FieldShell>

        <div className="flex items-center justify-between gap-3 md:justify-end">
          <span className="text-xs text-slate tabular-nums">
            {category._count.articles} artikel
          </span>
          <SaveButton pending={pending} variant="outline-navy">
            Simpan
          </SaveButton>
        </div>
      </div>
    </form>
  );
}
