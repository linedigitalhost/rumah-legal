import { z } from "zod";

export const ORDER_CODE_PATTERN = /^RLI-\d{4}-\d{4}$/;

export const orderStatusLookupSchema = z.object({
  code: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => ORDER_CODE_PATTERN.test(v), {
      message: "Format kode order tidak valid (contoh: RLI-2612-0001).",
    }),
});

export type PublicOrderMilestone = {
  status:
    | "DRAFT"
    | "SUBMITTED"
    | "VERIFYING"
    | "NEEDS_REVISION"
    | "IN_PROGRESS"
    | "COMPLETED"
    | "REJECTED"
    | "CANCELLED";
  at: string;
};

export type PublicOrderStatusResult = {
  code: string;
  packageName: string;
  status: PublicOrderMilestone["status"];
  submittedAt: string | null;
  updatedAt: string;
  milestones: PublicOrderMilestone[];
};

export type StatusLookupActionState =
  | { status: "idle"; code?: string }
  | { status: "error"; code?: string; message: string }
  | { status: "not_found"; code: string; message: string }
  | { status: "found"; code: string; result: PublicOrderStatusResult };

export const idleStatusLookupState: StatusLookupActionState = { status: "idle" };
