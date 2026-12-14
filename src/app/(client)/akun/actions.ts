"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import QRCode from "qrcode";

import { totpSchema } from "@/lib/validation/auth";
import { getAuth } from "@/server/auth";
import { allowAttempt, authErrorCode, GENERIC_ERROR, TOO_MANY } from "@/server/auth/action-utils";
import { getCurrentUser, requireUser } from "@/server/auth/session";
import { clientIp } from "@/server/rate-limit";
import { recordActivity } from "@/server/services/audit";

export type TwoFactorSetup =
  | { step: "password"; error?: string }
  | { step: "verify"; qr: string; secret: string; backupCodes: string[]; error?: string }
  | { step: "done"; backupCodes: string[] };

export async function twoFactorSetupAction(
  prev: TwoFactorSetup,
  formData: FormData,
): Promise<TwoFactorSetup> {
  const user = await requireUser("/akun/keamanan");
  const reqHeaders = await headers();
  const ip = clientIp(reqHeaders);

  if (!(await allowAttempt("2fa-setup", { perIp: 15, minutes: 15 }))) {
    return { ...(prev.step === "verify" ? prev : { step: "password" }), error: TOO_MANY };
  }

  if (prev.step === "verify") {
    const parsed = totpSchema.safeParse({ code: String(formData.get("code") ?? "") });
    if (!parsed.success) return { ...prev, error: parsed.error.issues[0]?.message };
    try {
      await getAuth().api.verifyTOTP({
        body: { code: parsed.data.code },
        headers: reqHeaders,
      });
      await recordActivity({
        actorId: user.id,
        action: "auth.2fa_enabled",
        entityType: "User",
        entityId: user.id,
        ipAddress: ip,
      });
    } catch (error) {
      await recordActivity({
        actorId: user.id,
        action: "auth.2fa_setup_failed",
        entityType: "User",
        entityId: user.id,
        metadata: { code: authErrorCode(error) ?? "INTERNAL_ERROR" },
        ipAddress: ip,
      });
      if (authErrorCode(error)) return { ...prev, error: "Kode tidak cocok. Coba kode terbaru." };
      console.error("[auth] konfirmasi 2FA gagal:", error);
      return { ...prev, error: GENERIC_ERROR };
    }
    return { step: "done", backupCodes: prev.backupCodes };
  }

  const password = String(formData.get("password") ?? "");
  if (!password) return { step: "password", error: "Masukkan kata sandi." };
  try {
    const result = await getAuth().api.enableTwoFactor({
      body: { password },
      headers: reqHeaders,
    });
    if (!("totpURI" in result)) return { step: "password", error: GENERIC_ERROR };
    return {
      step: "verify",
      qr: await QRCode.toDataURL(result.totpURI, { margin: 1, width: 220 }),
      secret: new URL(result.totpURI).searchParams.get("secret") ?? "",
      backupCodes: result.backupCodes,
    };
  } catch (error) {
    const code = authErrorCode(error);
    if (code === "INVALID_PASSWORD") return { step: "password", error: "Kata sandi salah." };
    console.error(`[auth] aktivasi 2FA gagal (${user.id}):`, error);
    return { step: "password", error: GENERIC_ERROR };
  }
}

export async function signOutAction() {
  const reqHeaders = await headers();
  const user = await getCurrentUser();
  await getAuth().api.signOut({ headers: reqHeaders });
  if (user) {
    await recordActivity({
      actorId: user.id,
      action: "auth.signout",
      entityType: "User",
      entityId: user.id,
      ipAddress: clientIp(reqHeaders),
    });
  }
  redirect("/masuk");
}
