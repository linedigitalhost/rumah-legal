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
      requireEmailVerification: true,
      minPasswordLength: PASSWORD_MIN,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 60 * 60,
      sendResetPassword: async ({ user, url }) => {
        // Tanpa await: waktu respons tidak membocorkan apakah email terdaftar.
        void sendMail({
          to: user.email,
          subject: "Setel kata sandi Rumah Legal Indonesia",
          text: [
            `Halo ${user.name},`,
            "",
            "Buka tautan berikut untuk menyetel kata sandi baru (berlaku 1 jam):",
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
      },
    },

    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      // Tidak login otomatis: semua sesi harus lewat halaman masuk (dan 2FA bila aktif).
      autoSignInAfterVerification: false,
      expiresIn: 60 * 60 * 24,
      afterEmailVerification: async (user, request) => {
        await recordActivity({
          actorId: user.id,
          action: "auth.email_verified",
          entityType: "User",
          entityId: user.id,
          ipAddress: request ? clientIp(request.headers) : null,
        });
      },
      sendVerificationEmail: async ({ user, url }) => {
        void sendMail({
          to: user.email,
          subject: "Verifikasi email Anda — Rumah Legal Indonesia",
          text: [
            `Halo ${user.name},`,
            "",
            "Buka tautan berikut untuk memverifikasi email Anda (berlaku 24 jam):",
            url,
            "",
            "PERHATIAN: Jika Anda TIDAK merasa mendaftar di Rumah Legal Indonesia,",
            "JANGAN buka tautan di atas dan abaikan email ini. Membuka tautan akan",
            "mengaktifkan akun dengan kata sandi yang dimasukkan saat pendaftaran tersebut.",
          ].join("\n"),
        });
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

    // Berlaku untuk endpoint HTTP /api/auth/*; server action punya rate limit sendiri.
    rateLimit: {
      enabled: true,
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 900, max: 10 },
        "/sign-up/email": { window: 3600, max: 5 },
        "/request-password-reset": { window: 900, max: 5 },
        "/send-verification-email": { window: 900, max: 5 },
        "/two-factor/*": { window: 900, max: 10 },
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
