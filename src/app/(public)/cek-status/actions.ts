"use server";

import { headers } from "next/headers";

import {
  orderStatusLookupSchema,
  type StatusLookupActionState,
} from "@/lib/validation/order-status-lookup";
import { clientIp, rateLimit } from "@/server/rate-limit";
import { lookupPublicOrderStatus } from "@/server/services/public-status.service";

export async function checkPublicOrderStatusAction(
  _prev: StatusLookupActionState,
  formData: FormData,
): Promise<StatusLookupActionState> {
  void _prev;
  const rawCode = String(formData.get("code") ?? "");
  const ip = clientIp(await headers());

  if (!rateLimit(`cek-status:${ip ?? "anon"}`, 20, 15 * 60_000)) {
    return {
      status: "error",
      code: rawCode,
      message: "Terlalu banyak pencarian dalam waktu singkat. Coba lagi beberapa menit lagi.",
    };
  }

  const parsed = orderStatusLookupSchema.safeParse({ code: rawCode });
  if (!parsed.success) {
    return {
      status: "error",
      code: rawCode,
      message: parsed.error.issues[0]?.message ?? "Kode order tidak valid.",
    };
  }

  const result = await lookupPublicOrderStatus(parsed.data.code);
  if (!result) {
    return {
      status: "not_found",
      code: parsed.data.code,
      message: "Kode order tidak ditemukan. Periksa kembali kode Anda atau hubungi kami.",
    };
  }

  return {
    status: "found",
    code: parsed.data.code,
    result,
  };
}
