import "server-only";

import { Prisma, type Role } from "@/generated/prisma/client";
import type { AppRole } from "@/lib/roles";
import type { CreateStaffUserInput, UpdateUserInput } from "@/lib/validation/user";
import { getAuth } from "@/server/auth";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";

// Pengelolaan pengguna & peran staf: HANYA SUPER_ADMIN (ARCHITECTURE.md §4).
// Setiap fungsi memanggil requireRole(["SUPER_ADMIN"]) sendiri di server
// dan mencatat ActivityLog tanpa data pribadi (PII).

export const USER_MANAGERS: readonly AppRole[] = ["SUPER_ADMIN"];

const PAGE_SIZE = 20;

export type UserErrorCode = "FORBIDDEN" | "NOT_FOUND" | "CONFLICT";

export class UserServiceError extends Error {
  readonly code: UserErrorCode;
  readonly field?: string;

  constructor(code: UserErrorCode, message: string, field?: string) {
    super(message);
    this.code = code;
    this.field = field;
  }
}

async function requireUserManager() {
  const actor = await requireRole(USER_MANAGERS, "/admin/pengguna");
  if (!USER_MANAGERS.includes(actor.role)) {
    throw new UserServiceError("FORBIDDEN", "Hanya Super Admin yang berhak mengelola pengguna.");
  }
  return actor;
}

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export type AdminUserFilter = {
  role?: Role | null;
  status?: "active" | "inactive" | null;
  q?: string;
  page?: number;
};

export async function listAdminUsers(filter: AdminUserFilter = {}) {
  await requireUserManager();

  const q = filter.q?.trim() ?? "";
  const page = Math.max(1, filter.page ?? 1);
  const where: Prisma.UserWhereInput = {};

  if (filter.role) where.role = filter.role;
  if (filter.status === "active") where.isActive = true;
  else if (filter.status === "inactive") where.isActive = false;

  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { phone: { contains: q } },
    ];
  }

  const [users, totalFiltered, groupedRoles] = await Promise.all([
    db.user.findMany({
      where,
      orderBy: [{ isActive: "desc" }, { role: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        emailVerified: true,
        twoFactorEnabled: true,
        createdAt: true,
      },
    }),
    db.user.count({ where }),
    db.user.groupBy({ by: ["role"], _count: { _all: true } }),
  ]);

  const roleCounts: Record<Role, number> = {
    CLIENT: 0,
    STAFF: 0,
    ADMIN: 0,
    DIRECTOR: 0,
    SUPER_ADMIN: 0,
  };
  let totalAll = 0;
  for (const row of groupedRoles) {
    roleCounts[row.role] = row._count._all;
    totalAll += row._count._all;
  }

  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));

  return {
    users,
    totalFiltered,
    totalAll,
    roleCounts,
    page: Math.min(page, totalPages),
    totalPages,
  };
}

export async function getAdminUser(id: string) {
  const actor = await requireUserManager();

  const [user, activeSuperAdminCount, history] = await Promise.all([
    db.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        emailVerified: true,
        twoFactorEnabled: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            ordersAsClient: true,
            ordersAssigned: true,
            leadsAssigned: true,
            sessions: true,
          },
        },
      },
    }),
    db.user.count({ where: { role: "SUPER_ADMIN", isActive: true } }),
    db.activityLog.findMany({
      where: { entityType: "User", entityId: id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        action: true,
        metadata: true,
        createdAt: true,
        actor: { select: { name: true, role: true } },
      },
    }),
  ]);

  if (!user) return null;

  return {
    user,
    isSelf: user.id === actor.id,
    isLastActiveSuperAdmin:
      user.role === "SUPER_ADMIN" && user.isActive && activeSuperAdminCount <= 1,
    history,
  };
}

export async function createStaffUser(
  input: CreateStaffUserInput,
  requestHeaders: Headers,
  ipAddress?: string | null,
) {
  const actor = await requireUserManager();

  const existing = await db.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });
  if (existing) {
    throw new UserServiceError("CONFLICT", "Alamat email tersebut sudah terdaftar.", "email");
  }

  let createdId: string;
  try {
    const created = await db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: input.name,
          email: input.email,
          phone: input.phone,
          role: input.role,
          emailVerified: false,
          isActive: true,
        },
        select: { id: true, email: true },
      });

      await tx.activityLog.create({
        data: {
          actorId: actor.id,
          action: "user.create",
          entityType: "User",
          entityId: user.id,
          ipAddress: ipAddress ?? null,
          metadata: {
            role: input.role,
            isActive: true,
          },
        },
      });

      return user;
    });
    createdId = created.id;
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new UserServiceError("CONFLICT", "Alamat email tersebut sudah terdaftar.", "email");
    }
    throw error;
  }

  let resetSent = true;
  try {
    await getAuth().api.requestPasswordReset({
      body: { email: input.email, redirectTo: "/setel-sandi" },
      headers: requestHeaders,
    });
  } catch (error) {
    resetSent = false;
    console.error("[admin/pengguna] gagal mengirim tautan setel sandi:", error);
  }

  return { id: createdId, resetSent };
}

export async function updateAdminUser(
  id: string,
  input: UpdateUserInput,
  ipAddress?: string | null,
) {
  const actor = await requireUserManager();

  if (id === actor.id && (input.role !== "SUPER_ADMIN" || !input.isActive)) {
    throw new UserServiceError(
      "FORBIDDEN",
      "Anda tidak dapat menurunkan peran atau menonaktifkan akun Anda sendiri.",
    );
  }

  return db.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<
      Array<{ id: string; name: string; phone: string | null; role: Role; isActive: boolean }>
    >`
      SELECT "id", "name", "phone", "role", "isActive"
      FROM "User"
      WHERE "id" = ${id}
      FOR UPDATE
    `;
    const existing = locked[0];
    if (!existing) {
      throw new UserServiceError("NOT_FOUND", "Pengguna tidak ditemukan.");
    }

    const removesSuperAdmin =
      existing.role === "SUPER_ADMIN" &&
      existing.isActive &&
      (input.role !== "SUPER_ADMIN" || !input.isActive);

    if (removesSuperAdmin) {
      const superAdmins = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id"
        FROM "User"
        WHERE "role" = 'SUPER_ADMIN' AND "isActive" = true
        FOR UPDATE
      `;
      if (superAdmins.length <= 1) {
        throw new UserServiceError(
          "FORBIDDEN",
          "Sistem harus memiliki minimal satu Super Admin yang aktif.",
        );
      }
    }

    const roleChanged = existing.role !== input.role;
    const activeChanged = existing.isActive !== input.isActive;
    const profileChanged = existing.name !== input.name || existing.phone !== input.phone;

    if (!roleChanged && !activeChanged && !profileChanged) {
      return { id, changed: false };
    }

    await tx.user.update({
      where: { id },
      data: {
        name: input.name,
        phone: input.phone,
        role: input.role,
        isActive: input.isActive,
      },
      select: { id: true },
    });

    // Cabut sesi aktif bila akun dinonaktifkan atau perannya berubah.
    if (roleChanged || !input.isActive) {
      await tx.session.deleteMany({ where: { userId: id } });
    }

    const actions: string[] = [];
    if (roleChanged) actions.push("user.change_role");
    if (activeChanged) actions.push(input.isActive ? "user.activate" : "user.deactivate");
    if (actions.length === 0) actions.push("user.update");

    const metadata = {
      previousRole: existing.role,
      role: input.role,
      previousIsActive: existing.isActive,
      isActive: input.isActive,
    };

    for (const action of actions) {
      await tx.activityLog.create({
        data: {
          actorId: actor.id,
          action,
          entityType: "User",
          entityId: id,
          ipAddress: ipAddress ?? null,
          metadata,
        },
      });
    }

    return { id, changed: true };
  });
}

export async function sendUserPasswordReset(
  id: string,
  requestHeaders: Headers,
  ipAddress?: string | null,
) {
  const actor = await requireUserManager();

  const user = await db.user.findUnique({
    where: { id },
    select: { id: true, email: true, isActive: true },
  });
  if (!user) {
    throw new UserServiceError("NOT_FOUND", "Pengguna tidak ditemukan.");
  }
  if (!user.isActive) {
    throw new UserServiceError(
      "FORBIDDEN",
      "Aktifkan akun terlebih dahulu sebelum mengirim tautan setel sandi.",
    );
  }

  await getAuth().api.requestPasswordReset({
    body: { email: user.email, redirectTo: "/setel-sandi" },
    headers: requestHeaders,
  });

  await db.activityLog.create({
    data: {
      actorId: actor.id,
      action: "user.send_password_reset",
      entityType: "User",
      entityId: id,
      ipAddress: ipAddress ?? null,
    },
  });
}

export async function revokeUserSessions(id: string, ipAddress?: string | null) {
  const actor = await requireUserManager();

  if (id === actor.id) {
    throw new UserServiceError(
      "FORBIDDEN",
      "Gunakan tombol Keluar untuk mengakhiri sesi Anda sendiri.",
    );
  }

  const user = await db.user.findUnique({ where: { id }, select: { id: true } });
  if (!user) {
    throw new UserServiceError("NOT_FOUND", "Pengguna tidak ditemukan.");
  }

  return db.$transaction(async (tx) => {
    const deleted = await tx.session.deleteMany({ where: { userId: id } });
    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "user.revoke_sessions",
        entityType: "User",
        entityId: id,
        ipAddress: ipAddress ?? null,
        metadata: { revokedCount: deleted.count },
      },
    });
    return deleted.count;
  });
}
