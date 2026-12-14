import "server-only";

import { Prisma } from "@/generated/prisma/client";
import type { AppRole } from "@/lib/roles";
import type { CategoryInput, PackageInput, RequirementInput } from "@/lib/validation/service";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";

// Pengelolaan katalog layanan untuk admin (ADMIN & SUPER_ADMIN).
// Setiap fungsi memanggil requireRole() sendiri di server (tidak mengandalkan caller/layout)
// dan mencatat perubahan penting ke ActivityLog.

export const CATALOG_MANAGERS: readonly AppRole[] = ["ADMIN", "SUPER_ADMIN"];

export type CatalogErrorCode = "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "IN_USE";

export class CatalogServiceError extends Error {
  readonly code: CatalogErrorCode;
  readonly field?: string;

  constructor(code: CatalogErrorCode, message: string, field?: string) {
    super(message);
    this.code = code;
    this.field = field;
  }
}

async function requireCatalogManager() {
  const actor = await requireRole(CATALOG_MANAGERS, "/admin/layanan");
  if (!CATALOG_MANAGERS.includes(actor.role)) {
    throw new CatalogServiceError(
      "FORBIDDEN",
      "Anda tidak memiliki hak akses untuk mengelola layanan.",
    );
  }
  return actor;
}

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function isForeignKeyError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";
}

export async function listAdminCatalog() {
  await requireCatalogManager();

  return db.serviceCategory.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      kbli: true,
      summary: true,
      icon: true,
      sortOrder: true,
      isActive: true,
      packages: {
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          slug: true,
          name: true,
          summary: true,
          priceFrom: true,
          priceNote: true,
          estimatedDays: true,
          isFeatured: true,
          isActive: true,
          sortOrder: true,
          _count: { select: { requirements: true, orders: true } },
        },
      },
    },
  });
}

export async function listCategoryOptions() {
  await requireCatalogManager();

  return db.serviceCategory.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, slug: true, isActive: true },
  });
}

export async function getAdminCategory(id: string) {
  await requireCatalogManager();

  return db.serviceCategory.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      name: true,
      kbli: true,
      summary: true,
      description: true,
      icon: true,
      sortOrder: true,
      isActive: true,
      updatedAt: true,
      _count: { select: { packages: true } },
    },
  });
}

export async function updateCategory(id: string, input: CategoryInput, ipAddress?: string | null) {
  const actor = await requireCatalogManager();

  const existing = await db.serviceCategory.findUnique({
    where: { id },
    select: { id: true, slug: true, name: true, isActive: true },
  });
  if (!existing) {
    throw new CatalogServiceError("NOT_FOUND", "Kategori layanan tidak ditemukan.");
  }

  const slugTaken = await db.serviceCategory.findFirst({
    where: { slug: input.slug, NOT: { id } },
    select: { id: true },
  });
  if (slugTaken) {
    throw new CatalogServiceError(
      "CONFLICT",
      "Slug kategori sudah digunakan oleh kategori lain.",
      "slug",
    );
  }

  try {
    return await db.$transaction(async (tx) => {
      const updated = await tx.serviceCategory.update({
        where: { id },
        data: {
          name: input.name,
          slug: input.slug,
          kbli: input.kbli,
          summary: input.summary,
          description: input.description,
          icon: input.icon,
          sortOrder: input.sortOrder,
          isActive: input.isActive,
        },
        select: { id: true, slug: true, name: true },
      });

      await tx.activityLog.create({
        data: {
          actorId: actor.id,
          action: "category.update",
          entityType: "ServiceCategory",
          entityId: id,
          ipAddress: ipAddress ?? null,
          metadata: {
            previousName: existing.name,
            name: input.name,
            previousSlug: existing.slug,
            slug: input.slug,
            previousIsActive: existing.isActive,
            isActive: input.isActive,
          },
        },
      });

      return updated;
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new CatalogServiceError(
        "CONFLICT",
        "Slug kategori sudah digunakan oleh kategori lain.",
        "slug",
      );
    }
    throw error;
  }
}

export async function getAdminPackage(id: string) {
  await requireCatalogManager();

  return db.servicePackage.findUnique({
    where: { id },
    select: {
      id: true,
      categoryId: true,
      slug: true,
      name: true,
      summary: true,
      description: true,
      priceFrom: true,
      priceNote: true,
      estimatedDays: true,
      isFeatured: true,
      isActive: true,
      sortOrder: true,
      updatedAt: true,
      category: { select: { id: true, slug: true, name: true, isActive: true } },
      _count: { select: { orders: true } },
      requirements: {
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
        select: {
          id: true,
          label: true,
          description: true,
          isRequired: true,
          acceptedMime: true,
          maxFiles: true,
          sortOrder: true,
          _count: { select: { documents: true } },
        },
      },
    },
  });
}

export async function createPackage(input: PackageInput, ipAddress?: string | null) {
  const actor = await requireCatalogManager();

  const [category, slugTaken] = await Promise.all([
    db.serviceCategory.findUnique({ where: { id: input.categoryId }, select: { id: true } }),
    db.servicePackage.findUnique({ where: { slug: input.slug }, select: { id: true } }),
  ]);

  if (!category) {
    throw new CatalogServiceError(
      "NOT_FOUND",
      "Kategori layanan yang dipilih tidak ditemukan.",
      "categoryId",
    );
  }
  if (slugTaken) {
    throw new CatalogServiceError(
      "CONFLICT",
      "Slug paket sudah digunakan oleh paket lain.",
      "slug",
    );
  }

  try {
    return await db.$transaction(async (tx) => {
      const created = await tx.servicePackage.create({
        data: {
          categoryId: input.categoryId,
          name: input.name,
          slug: input.slug,
          summary: input.summary,
          description: input.description,
          priceFrom: input.priceFrom,
          priceNote: input.priceNote,
          estimatedDays: input.estimatedDays,
          sortOrder: input.sortOrder,
          isFeatured: input.isFeatured,
          isActive: input.isActive,
        },
        select: { id: true, slug: true, name: true },
      });

      await tx.activityLog.create({
        data: {
          actorId: actor.id,
          action: "package.create",
          entityType: "ServicePackage",
          entityId: created.id,
          ipAddress: ipAddress ?? null,
          metadata: {
            categoryId: input.categoryId,
            name: input.name,
            slug: input.slug,
            priceFrom: input.priceFrom,
            isFeatured: input.isFeatured,
            isActive: input.isActive,
          },
        },
      });

      return created;
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new CatalogServiceError(
        "CONFLICT",
        "Slug paket sudah digunakan oleh paket lain.",
        "slug",
      );
    }
    throw error;
  }
}

export async function updatePackage(id: string, input: PackageInput, ipAddress?: string | null) {
  const actor = await requireCatalogManager();

  const [existing, category, slugTaken] = await Promise.all([
    db.servicePackage.findUnique({
      where: { id },
      select: {
        id: true,
        categoryId: true,
        slug: true,
        name: true,
        priceFrom: true,
        isActive: true,
        isFeatured: true,
      },
    }),
    db.serviceCategory.findUnique({ where: { id: input.categoryId }, select: { id: true } }),
    db.servicePackage.findFirst({ where: { slug: input.slug, NOT: { id } }, select: { id: true } }),
  ]);

  if (!existing) {
    throw new CatalogServiceError("NOT_FOUND", "Paket layanan tidak ditemukan.");
  }
  if (!category) {
    throw new CatalogServiceError(
      "NOT_FOUND",
      "Kategori layanan yang dipilih tidak ditemukan.",
      "categoryId",
    );
  }
  if (slugTaken) {
    throw new CatalogServiceError(
      "CONFLICT",
      "Slug paket sudah digunakan oleh paket lain.",
      "slug",
    );
  }

  const priceChanged = existing.priceFrom !== input.priceFrom;
  const action = priceChanged ? "package.update_price" : "package.update";

  try {
    return await db.$transaction(async (tx) => {
      const updated = await tx.servicePackage.update({
        where: { id },
        data: {
          categoryId: input.categoryId,
          name: input.name,
          slug: input.slug,
          summary: input.summary,
          description: input.description,
          priceFrom: input.priceFrom,
          priceNote: input.priceNote,
          estimatedDays: input.estimatedDays,
          sortOrder: input.sortOrder,
          isFeatured: input.isFeatured,
          isActive: input.isActive,
        },
        select: { id: true, slug: true, name: true },
      });

      await tx.activityLog.create({
        data: {
          actorId: actor.id,
          action,
          entityType: "ServicePackage",
          entityId: id,
          ipAddress: ipAddress ?? null,
          metadata: {
            name: input.name,
            previousSlug: existing.slug,
            slug: input.slug,
            previousPriceFrom: existing.priceFrom,
            priceFrom: input.priceFrom,
            previousIsActive: existing.isActive,
            isActive: input.isActive,
            isFeatured: input.isFeatured,
          },
        },
      });

      return updated;
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new CatalogServiceError(
        "CONFLICT",
        "Slug paket sudah digunakan oleh paket lain.",
        "slug",
      );
    }
    throw error;
  }
}

export async function togglePackageActive(id: string, ipAddress?: string | null) {
  const actor = await requireCatalogManager();

  const existing = await db.servicePackage.findUnique({
    where: { id },
    select: { id: true, name: true, slug: true, isActive: true },
  });
  if (!existing) {
    throw new CatalogServiceError("NOT_FOUND", "Paket layanan tidak ditemukan.");
  }

  const nextActive = !existing.isActive;
  return db.$transaction(async (tx) => {
    const updated = await tx.servicePackage.update({
      where: { id },
      data: { isActive: nextActive },
      select: { id: true, isActive: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: nextActive ? "package.activate" : "package.deactivate",
        entityType: "ServicePackage",
        entityId: id,
        ipAddress: ipAddress ?? null,
        metadata: {
          name: existing.name,
          slug: existing.slug,
          previousIsActive: existing.isActive,
          isActive: nextActive,
        },
      },
    });

    return updated;
  });
}

export async function createRequirement(
  packageId: string,
  input: RequirementInput,
  ipAddress?: string | null,
) {
  const actor = await requireCatalogManager();

  const pkg = await db.servicePackage.findUnique({
    where: { id: packageId },
    select: { id: true, name: true },
  });
  if (!pkg) {
    throw new CatalogServiceError("NOT_FOUND", "Paket layanan tidak ditemukan.");
  }

  return db.$transaction(async (tx) => {
    const created = await tx.packageRequirement.create({
      data: {
        packageId,
        label: input.label,
        description: input.description,
        isRequired: input.isRequired,
        acceptedMime: input.acceptedMime,
        maxFiles: input.maxFiles,
        sortOrder: input.sortOrder,
      },
      select: { id: true, label: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "package_requirement.create",
        entityType: "PackageRequirement",
        entityId: created.id,
        ipAddress: ipAddress ?? null,
        metadata: {
          packageId,
          packageName: pkg.name,
          label: input.label,
          isRequired: input.isRequired,
          maxFiles: input.maxFiles,
        },
      },
    });

    return created;
  });
}

export async function updateRequirement(
  requirementId: string,
  input: RequirementInput,
  ipAddress?: string | null,
) {
  const actor = await requireCatalogManager();

  const existing = await db.packageRequirement.findUnique({
    where: { id: requirementId },
    select: { id: true, packageId: true, label: true },
  });
  if (!existing) {
    throw new CatalogServiceError("NOT_FOUND", "Syarat dokumen tidak ditemukan.");
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.packageRequirement.update({
      where: { id: requirementId },
      data: {
        label: input.label,
        description: input.description,
        isRequired: input.isRequired,
        acceptedMime: input.acceptedMime,
        maxFiles: input.maxFiles,
        sortOrder: input.sortOrder,
      },
      select: { id: true, label: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "package_requirement.update",
        entityType: "PackageRequirement",
        entityId: requirementId,
        ipAddress: ipAddress ?? null,
        metadata: {
          packageId: existing.packageId,
          previousLabel: existing.label,
          label: input.label,
          isRequired: input.isRequired,
          maxFiles: input.maxFiles,
        },
      },
    });

    return updated;
  });
}

export async function deleteRequirement(requirementId: string, ipAddress?: string | null) {
  const actor = await requireCatalogManager();

  try {
    return await db.$transaction(async (tx) => {
      // Kunci baris PackageRequirement dengan FOR UPDATE untuk mencegah race dengan
      // transaksi pembuatan OrderDocument (FK memakai ON DELETE SET NULL).
      const locked = await tx.$queryRaw<Array<{ id: string; packageId: string; label: string }>>`
        SELECT "id", "packageId", "label"
        FROM "PackageRequirement"
        WHERE "id" = ${requirementId}
        FOR UPDATE
      `;
      const existing = locked[0];
      if (!existing) {
        throw new CatalogServiceError("NOT_FOUND", "Syarat dokumen tidak ditemukan.");
      }

      const usedCount = await tx.orderDocument.count({ where: { requirementId } });
      if (usedCount > 0) {
        throw new CatalogServiceError(
          "IN_USE",
          "Syarat dokumen ini sudah dipakai pada dokumen order dan tidak dapat dihapus.",
        );
      }

      await tx.packageRequirement.delete({ where: { id: requirementId } });

      await tx.activityLog.create({
        data: {
          actorId: actor.id,
          action: "package_requirement.delete",
          entityType: "PackageRequirement",
          entityId: requirementId,
          ipAddress: ipAddress ?? null,
          metadata: {
            packageId: existing.packageId,
            label: existing.label,
          },
        },
      });

      return { id: requirementId };
    });
  } catch (error) {
    if (error instanceof CatalogServiceError) throw error;
    if (isForeignKeyError(error)) {
      throw new CatalogServiceError(
        "IN_USE",
        "Syarat dokumen ini sudah dipakai pada dokumen order dan tidak dapat dihapus.",
      );
    }
    throw error;
  }
}
