import "server-only";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { type AppRole, isStaffRole, STAFF_ROLES } from "@/lib/roles";
import { getAuth } from "@/server/auth";
import { db } from "@/server/db";

// Satu-satunya cara memeriksa akses di server (ADR 0003). Panggil di setiap halaman,
// server action, dan service yang membutuhkan login — bukan hanya di layout.

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: AppRole;
  twoFactorEnabled: boolean;
};

/** Pengguna yang sedang login, dibaca langsung dari DB (peran/status selalu terbaru). */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // headers() harus lebih dulu: menandai render dinamis sebelum auth/DB disentuh saat build.
  const requestHeaders = new Headers(await headers());
  // cookies() (bukan header asli) memuat cookie yang baru diganti oleh server action, mis.
  // sesi baru setelah 2FA diaktifkan; tanpa ini render ulang mengira pengguna sudah keluar.
  requestHeaders.set("cookie", (await cookies()).toString());
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      twoFactorEnabled: true,
    },
  });
  if (!user?.isActive) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    twoFactorEnabled: user.twoFactorEnabled,
  };
});

export async function requireUser(next = "/akun"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/masuk?next=${encodeURIComponent(next)}`);
  return user;
}

/**
 * Akses area staf: harus login, berperan sesuai `roles`, dan 2FA aktif.
 * Klien dialihkan ke akunnya sendiri.
 */
export async function requireRole(
  roles: readonly AppRole[] = STAFF_ROLES,
  next = "/admin",
): Promise<CurrentUser> {
  const user = await requireUser(next);
  if (!roles.includes(user.role)) redirect(isStaffRole(user.role) ? "/admin" : "/akun");
  if (isStaffRole(user.role) && !user.twoFactorEnabled) redirect("/akun/keamanan?wajib=1");
  return user;
}
