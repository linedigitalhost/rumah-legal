import { z } from "@/lib/zod";

export const ORDER_FORM_FIELD_TYPES = ["text", "textarea", "number", "select", "date"] as const;
export type FormFieldType = (typeof ORDER_FORM_FIELD_TYPES)[number];

export type FormFieldDef = {
  name: string;
  label: string;
  type: FormFieldType;
  required?: boolean;
  options?: string[];
  help?: string;
};

export const ORDER_FORM_LIMITS = {
  textMax: 250,
  textareaMax: 4000,
  numberMax: 1_000_000_000_000_000,
} as const;

export const formFieldSchema: z.ZodType<FormFieldDef> = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .regex(/^[a-zA-Z][a-zA-Z0-9_]*$/),
  label: z.string().trim().min(1).max(160),
  type: z.enum(ORDER_FORM_FIELD_TYPES),
  required: z.boolean().optional(),
  options: z.array(z.string().trim().min(1).max(120)).optional(),
  help: z.string().trim().max(300).optional(),
});

const formSchemaList = z.array(formFieldSchema);

/** Mengurai `ServicePackage.formSchema` (Json) secara aman; mengembalikan `[]` bila tidak valid. */
export function parseFormSchema(raw: unknown): FormFieldDef[] {
  const parsed = formSchemaList.safeParse(raw);
  return parsed.success ? parsed.data : [];
}

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map((part) => Number.parseInt(part, 10));
  if (!y || !m || !d) return false;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function buildFieldSchema(field: FormFieldDef): z.ZodType<string | number | undefined> {
  const required = Boolean(field.required);

  switch (field.type) {
    case "text": {
      const base = z
        .string()
        .trim()
        .max(
          ORDER_FORM_LIMITS.textMax,
          `${field.label} maksimal ${ORDER_FORM_LIMITS.textMax} karakter.`,
        );
      return required
        ? base.min(1, `${field.label} wajib diisi.`)
        : base.transform((val) => (val === "" ? undefined : val));
    }

    case "textarea": {
      const base = z
        .string()
        .trim()
        .max(
          ORDER_FORM_LIMITS.textareaMax,
          `${field.label} maksimal ${ORDER_FORM_LIMITS.textareaMax} karakter.`,
        );
      return required
        ? base.min(1, `${field.label} wajib diisi.`)
        : base.transform((val) => (val === "" ? undefined : val));
    }

    case "number": {
      return z
        .union([z.string(), z.number()])
        .transform((val) => (typeof val === "number" ? String(val) : val.trim()))
        .superRefine((val, ctx) => {
          if (val === "") {
            if (required) {
              ctx.addIssue({ code: "custom", message: `${field.label} wajib diisi.` });
            }
            return;
          }
          const num = Number(val);
          if (!Number.isFinite(num) || num < 0 || num > ORDER_FORM_LIMITS.numberMax) {
            ctx.addIssue({
              code: "custom",
              message: `${field.label} harus berupa angka yang valid.`,
            });
          }
        })
        .transform((val) => (val === "" ? undefined : Number(val)));
    }

    case "select": {
      const options = field.options ?? [];
      return z
        .string()
        .trim()
        .superRefine((val, ctx) => {
          if (val === "") {
            if (required) {
              ctx.addIssue({ code: "custom", message: `${field.label} wajib dipilih.` });
            }
            return;
          }
          if (!options.includes(val)) {
            ctx.addIssue({
              code: "custom",
              message: `Pilihan untuk ${field.label} tidak valid.`,
            });
          }
        })
        .transform((val) => (val === "" ? undefined : val));
    }

    case "date": {
      return z
        .string()
        .trim()
        .superRefine((val, ctx) => {
          if (val === "") {
            if (required) {
              ctx.addIssue({ code: "custom", message: `${field.label} wajib diisi.` });
            }
            return;
          }
          if (!isValidIsoDate(val)) {
            ctx.addIssue({
              code: "custom",
              message: `${field.label} harus berupa tanggal yang valid.`,
            });
          }
        })
        .transform((val) => (val === "" ? undefined : val));
    }
  }
}

export type StoredOrderFormData = Record<string, string | number>;

/** Membangun skema zod dinamis dari `ServicePackage.formSchema`. Field di luar skema dibuang. */
export function buildOrderFormSchema(fields: FormFieldDef[]) {
  const shape: Record<string, z.ZodType<string | number | undefined>> = {};
  for (const field of fields) {
    const fieldSchema = buildFieldSchema(field);
    // Field opsional yang tidak tersimpan di JSON (omitted/undefined) harus tetap lolos saat submit ulang.
    shape[field.name] = z.preprocess(
      (val) => (val === undefined || val === null ? "" : val),
      fieldSchema,
    ) as z.ZodType<string | number | undefined>;
  }
  return z.object(shape).transform((parsed) => {
    const clean: StoredOrderFormData = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (value !== undefined && value !== "") {
        clean[key] = value;
      }
    }
    return clean;
  });
}

/** Mengubah objek `Order.formData` (Json) menjadi nilai string untuk input HTML. */
export function toFormInputValues(raw: unknown, fields: FormFieldDef[]): Record<string, string> {
  const values: Record<string, string> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return values;
  const record = raw as Record<string, unknown>;
  for (const field of fields) {
    const val = record[field.name];
    if (typeof val === "string" || typeof val === "number") {
      values[field.name] = String(val);
    }
  }
  return values;
}

/** Mengambil hanya key yang didefinisikan `formSchema` dari `FormData`. */
export function extractOrderFormValues(
  formData: FormData,
  fields: FormFieldDef[],
): Record<string, string> {
  const values: Record<string, string> = {};
  for (const field of fields) {
    values[field.name] = String(formData.get(field.name) ?? "");
  }
  return values;
}

export function orderFormFieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !errors[key]) errors[key] = issue.message;
  }
  return errors;
}

export type OrderFormActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
};

export const idleOrderFormState: OrderFormActionState = { status: "idle" };

const MIME_LABELS: Record<string, string> = {
  "application/pdf": "PDF",
  "image/jpeg": "JPG",
  "image/png": "PNG",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX",
};

export function formatAcceptedMimes(mimes: readonly string[]): string {
  const labels = mimes.map((mime) => MIME_LABELS[mime] ?? mime);
  return Array.from(new Set(labels)).join(", ");
}

export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
  }
  if (bytes >= 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${bytes} B`;
}
