import "server-only";

import { Prisma, type PropertyListingType, type PropertyType } from "@/generated/prisma/client";
import { bigintToString } from "@/lib/money";
import { clampPage } from "@/lib/pagination";
import type { AppRole } from "@/lib/roles";
import { isValidRecordId } from "@/lib/validation/id";
import {
  PROPERTY_LIMITS,
  type PropertyImageCreateInput,
  type PropertyImageUpdateInput,
  type PropertyInput,
} from "@/lib/validation/property";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";
import {
  deleteUnusedPublicImages,
  ensurePublicImageExists,
} from "@/server/services/public-file.service";

// Pengelolaan properti & galeri untuk admin (ADMIN & SUPER_ADMIN).
// Tidak menghapus permanen properti yang sudah dibuat (tarik dari publik lewat isPublished: false).

export const PROPERTY_MANAGERS: readonly AppRole[] = ["ADMIN", "SUPER_ADMIN"];

export type PropertyErrorCode = "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "INVALID_INPUT";

export class PropertyServiceError extends Error {
  readonly code: PropertyErrorCode;
  readonly field?: string;

  constructor(code: PropertyErrorCode, message: string, field?: string) {
    super(message);
    this.code = code;
    this.field = field;
  }
}

async function requirePropertyManager() {
  const actor = await requireRole(PROPERTY_MANAGERS, "/admin/properti");
  if (!PROPERTY_MANAGERS.includes(actor.role)) {
    throw new PropertyServiceError("FORBIDDEN", "Anda tidak berhak mengelola properti.");
  }
  return actor;
}

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function assertValidIdOrThrow(value: unknown) {
  if (!isValidRecordId(value)) {
    throw new PropertyServiceError("NOT_FOUND", "Data properti tidak ditemukan.");
  }
}

export type AdminPropertyListFilter = {
  q?: string;
  status?: "all" | "published" | "draft";
  listingType?: PropertyListingType | "";
  propertyType?: PropertyType | "";
  page?: number;
  pageSize?: number;
};

export async function listAdminProperties(filter: AdminPropertyListFilter = {}) {
  await requirePropertyManager();

  const q = filter.q?.trim() ?? "";
  const status = filter.status ?? "all";
  const pageSize = Math.min(Math.max(filter.pageSize ?? 12, 1), 50);

  const where: Prisma.PropertyWhereInput = {
    ...(status === "published" ? { isPublished: true } : {}),
    ...(status === "draft" ? { isPublished: false } : {}),
    ...(filter.listingType ? { listingType: filter.listingType } : {}),
    ...(filter.propertyType ? { propertyType: filter.propertyType } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
            { city: { contains: q, mode: "insensitive" } },
            { district: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [filteredTotal, totalAll, publishedAll, draftAll] = await Promise.all([
    db.property.count({ where }),
    db.property.count(),
    db.property.count({ where: { isPublished: true } }),
    db.property.count({ where: { isPublished: false } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredTotal / pageSize));
  const page = Math.min(clampPage(filter.page), totalPages);
  const skip = (page - 1) * pageSize;

  const rows = await db.property.findMany({
    where,
    orderBy: [{ isFeatured: "desc" }, { updatedAt: "desc" }],
    skip,
    take: pageSize,
    select: {
      id: true,
      slug: true,
      title: true,
      listingType: true,
      propertyType: true,
      status: true,
      price: true,
      pricePeriod: true,
      city: true,
      district: true,
      isPublished: true,
      isFeatured: true,
      updatedAt: true,
      images: {
        orderBy: { sortOrder: "asc" },
        take: 1,
        select: { fileId: true, alt: true },
      },
      _count: { select: { images: true } },
    },
  });

  return {
    items: rows.map((row) => ({
      ...row,
      price: bigintToString(row.price),
    })),
    total: filteredTotal,
    page,
    totalPages,
    counts: { all: totalAll, published: publishedAll, draft: draftAll },
  };
}

export async function getAdminProperty(propertyId: string) {
  await requirePropertyManager();
  if (!isValidRecordId(propertyId)) return null;

  const row = await db.property.findUnique({
    where: { id: propertyId },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      listingType: true,
      propertyType: true,
      status: true,
      price: true,
      pricePeriod: true,
      city: true,
      district: true,
      address: true,
      landAreaM2: true,
      buildingAreaM2: true,
      bedrooms: true,
      bathrooms: true,
      certificate: true,
      latitude: true,
      longitude: true,
      isPublished: true,
      isFeatured: true,
      createdAt: true,
      updatedAt: true,
      images: {
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
        select: {
          id: true,
          fileId: true,
          alt: true,
          sortOrder: true,
        },
      },
    },
  });

  if (!row) return null;
  return {
    ...row,
    price: bigintToString(row.price),
  };
}

export async function createProperty(
  data: PropertyInput,
  publishNow: boolean,
  ipAddress: string | null = null,
) {
  const actor = await requirePropertyManager();

  try {
    return await db.$transaction(async (tx) => {
      const created = await tx.property.create({
        data: {
          title: data.title,
          slug: data.slug,
          description: data.description,
          listingType: data.listingType,
          propertyType: data.propertyType,
          status: data.status,
          price: data.price,
          pricePeriod: data.pricePeriod,
          city: data.city,
          district: data.district,
          address: data.address,
          landAreaM2: data.landAreaM2,
          buildingAreaM2: data.buildingAreaM2,
          bedrooms: data.bedrooms,
          bathrooms: data.bathrooms,
          certificate: data.certificate,
          latitude: data.latitude,
          longitude: data.longitude,
          isFeatured: data.isFeatured,
          isPublished: publishNow,
        },
        select: { id: true, slug: true, isPublished: true },
      });

      await tx.activityLog.create({
        data: {
          actorId: actor.id,
          action: publishNow ? "property.publish" : "property.create",
          entityType: "Property",
          entityId: created.id,
          ipAddress,
          metadata: {
            slug: created.slug,
            city: data.city,
            listingType: data.listingType,
            isPublished: created.isPublished,
          },
        },
      });

      return created;
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new PropertyServiceError("CONFLICT", "Slug properti sudah digunakan.", "slug");
    }
    throw error;
  }
}

export async function updateProperty(
  propertyId: string,
  data: PropertyInput,
  publishIntent: "keep" | "publish" | "draft",
  ipAddress: string | null = null,
) {
  const actor = await requirePropertyManager();
  assertValidIdOrThrow(propertyId);

  const existing = await db.property.findUnique({
    where: { id: propertyId },
    select: { id: true, isPublished: true },
  });
  if (!existing) {
    throw new PropertyServiceError("NOT_FOUND", "Properti tidak ditemukan.");
  }

  const nextPublished =
    publishIntent === "keep" ? existing.isPublished : publishIntent === "publish";

  try {
    return await db.$transaction(async (tx) => {
      const updated = await tx.property.update({
        where: { id: propertyId },
        data: {
          title: data.title,
          slug: data.slug,
          description: data.description,
          listingType: data.listingType,
          propertyType: data.propertyType,
          status: data.status,
          price: data.price,
          pricePeriod: data.pricePeriod,
          city: data.city,
          district: data.district,
          address: data.address,
          landAreaM2: data.landAreaM2,
          buildingAreaM2: data.buildingAreaM2,
          bedrooms: data.bedrooms,
          bathrooms: data.bathrooms,
          certificate: data.certificate,
          latitude: data.latitude,
          longitude: data.longitude,
          isFeatured: data.isFeatured,
          isPublished: nextPublished,
        },
        select: { id: true, slug: true, isPublished: true },
      });

      const action =
        existing.isPublished !== nextPublished
          ? nextPublished
            ? "property.publish"
            : "property.unpublish"
          : "property.update";

      await tx.activityLog.create({
        data: {
          actorId: actor.id,
          action,
          entityType: "Property",
          entityId: updated.id,
          ipAddress,
          metadata: {
            slug: updated.slug,
            city: data.city,
            listingType: data.listingType,
            isPublished: updated.isPublished,
          },
        },
      });

      return updated;
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new PropertyServiceError("CONFLICT", "Slug properti sudah digunakan.", "slug");
    }
    throw error;
  }
}

export async function setPropertyPublished(
  propertyId: string,
  publish: boolean,
  ipAddress: string | null = null,
) {
  const actor = await requirePropertyManager();
  assertValidIdOrThrow(propertyId);

  const existing = await db.property.findUnique({
    where: { id: propertyId },
    select: { id: true, slug: true, isPublished: true },
  });
  if (!existing) {
    throw new PropertyServiceError("NOT_FOUND", "Properti tidak ditemukan.");
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.property.update({
      where: { id: propertyId },
      data: { isPublished: publish },
      select: { id: true, slug: true, isPublished: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: publish ? "property.publish" : "property.unpublish",
        entityType: "Property",
        entityId: updated.id,
        ipAddress,
        metadata: { slug: updated.slug, from: String(existing.isPublished), to: String(publish) },
      },
    });

    return updated;
  });
}

export async function addPropertyImage(
  propertyId: string,
  data: PropertyImageCreateInput,
  ipAddress: string | null = null,
) {
  const actor = await requirePropertyManager();
  assertValidIdOrThrow(propertyId);

  const [propertyExists, fileValid, currentImages] = await Promise.all([
    db.property.findUnique({ where: { id: propertyId }, select: { id: true } }),
    ensurePublicImageExists(data.fileId),
    db.propertyImage.findMany({
      where: { propertyId },
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    }),
  ]);

  if (!propertyExists) {
    throw new PropertyServiceError("NOT_FOUND", "Properti tidak ditemukan.");
  }
  if (!fileValid) {
    throw new PropertyServiceError(
      "INVALID_INPUT",
      "File gambar tidak valid atau belum tersimpan sebagai gambar publik.",
    );
  }
  if (currentImages.length >= PROPERTY_LIMITS.galleryMaxImages) {
    throw new PropertyServiceError(
      "INVALID_INPUT",
      `Galeri maksimal ${PROPERTY_LIMITS.galleryMaxImages} foto per properti.`,
    );
  }

  const nextSort = currentImages.length > 0 ? currentImages[0]!.sortOrder + 1 : 0;

  return db.$transaction(async (tx) => {
    const created = await tx.propertyImage.create({
      data: {
        propertyId,
        fileId: data.fileId,
        alt: data.alt,
        sortOrder: nextSort,
      },
      select: { id: true, fileId: true, alt: true, sortOrder: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "property_image.add",
        entityType: "Property",
        entityId: propertyId,
        ipAddress,
        metadata: { imageId: created.id, sortOrder: created.sortOrder },
      },
    });

    return created;
  });
}

export async function updatePropertyImage(
  propertyId: string,
  imageId: string,
  data: PropertyImageUpdateInput,
  ipAddress: string | null = null,
) {
  const actor = await requirePropertyManager();
  assertValidIdOrThrow(propertyId);
  assertValidIdOrThrow(imageId);

  const existing = await db.propertyImage.findFirst({
    where: { id: imageId, propertyId },
    select: { id: true },
  });
  if (!existing) {
    throw new PropertyServiceError("NOT_FOUND", "Foto galeri tidak ditemukan.");
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.propertyImage.update({
      where: { id: imageId },
      data: { alt: data.alt, sortOrder: data.sortOrder },
      select: { id: true, alt: true, sortOrder: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "property_image.update",
        entityType: "Property",
        entityId: propertyId,
        ipAddress,
        metadata: { imageId, sortOrder: updated.sortOrder },
      },
    });

    return updated;
  });
}

export async function removePropertyImage(
  propertyId: string,
  imageId: string,
  ipAddress: string | null = null,
) {
  const actor = await requirePropertyManager();
  assertValidIdOrThrow(propertyId);
  assertValidIdOrThrow(imageId);

  const existing = await db.propertyImage.findFirst({
    where: { id: imageId, propertyId },
    select: { id: true, fileId: true },
  });
  if (!existing) {
    throw new PropertyServiceError("NOT_FOUND", "Foto galeri tidak ditemukan.");
  }

  await db.$transaction(async (tx) => {
    await tx.propertyImage.delete({ where: { id: imageId } });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "property_image.remove",
        entityType: "Property",
        entityId: propertyId,
        ipAddress,
        metadata: { imageId },
      },
    });
  });
  await deleteUnusedPublicImages([existing.fileId]);
}
