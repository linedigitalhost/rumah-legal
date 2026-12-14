import "server-only";

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";

import { PASSWORD_MIN } from "@/lib/validation/auth";
import { db } from "@/server/db";
import { sendMail } from "@/server/email/mailer";
import { clientIp } from "@/server/rate-limit";
import { recordActivity } from "@/server/services/audit";

// Konfigurasi Better Auth (ADR 0003). Dibuat saat pertama dipakai agar `next build`
// tidak membutuhkan BETTER_AUTH_SECRET.

function createAuth() {
  return betterAuth({
    appName: "Rumah Legal Indonesia",
    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    database: prismaAdapter(db, { provider: "postgresql" }),

    user: {
      additionalFields: {
        // input: false → tidak bisa diisi lewat pendaftaran/ubah profil.
        role: { type: "string", defaultValue: "CLIENT", input: false },
        isActive: { type: "boolean", defaultValue: true, input: false },
        phone: { type: "string", required: false },
      },
    },

    emailAndPassword: {
      enabled: true,
      // Akun dibuat oleh signUpAction (klien) atau Super Admin (staf), selalu tanpa sandi.
      disableSignUp: true,
      requireEmailVerification: true,
      minPasswordLength: PASSWORD_MIN,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 60 * 60,
      sendResetPassword: async ({ user, url }) => {
        // Tanpa await: waktu respons tidak membocorkan apakah email terdaftar.
        // Akun yang belum aktif: tautan ini sekaligus mengaktifkannya.
        const activation = !user.emailVerified;
        void sendMail({
          to: user.email,
          subject: activation
            ? "Aktifkan akun Rumah Legal Indonesia"
            : "Setel kata sandi Rumah Legal Indonesia",
          text: [
            `Halo ${user.name},`,
            "",
            activation
              ? "Buka tautan berikut untuk menyetel kata sandi dan mengaktifkan akun (berlaku 1 jam):"
              : "Buka tautan berikut untuk menyetel kata sandi baru (berlaku 1 jam):",
            url,
            "",
            "Bila Anda tidak memintanya, abaikan email ini.",
          ].join("\n"),
        });
      },
      // Tautan reset hanya sampai ke pemilik email → sekaligus membuktikan email.
      onPasswordReset: async ({ user }, request) => {
        await db.user.update({ where: { id: user.id }, data: { emailVerified: true } });
        await recordActivity({
          actorId: user.id,
          action: "auth.password_reset",
          entityType: "User",
          entityId: user.id,
          ipAddress: request ? clientIp(request.headers) : null,
        });
        // Penyetelan sandi pertama = email terbukti milik pendaftar.
        if (!user.emailVerified) {
          await recordActivity({
            actorId: user.id,
            action: "auth.email_verified",
            entityType: "User",
            entityId: user.id,
            ipAddress: request ? clientIp(request.headers) : null,
          });
        }
      },
    },

    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },

    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            const user = await db.user.findUnique({
              where: { id: session.userId },
              select: { isActive: true },
            });
            if (!user?.isActive) {
              throw new APIError("FORBIDDEN", { code: "ACCOUNT_DISABLED" });
            }
          },
        },
      },
    },

    advanced: {
      // Di belakang Cloudflare Tunnel.
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"] },
    },

    plugins: [
      twoFactor({ issuer: "Rumah Legal Indonesia" }),
      nextCookies(), // harus terakhir: meneruskan cookie dari server action
    ],
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  instance ??= createAuth();
  return instance;
}
