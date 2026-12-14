import "server-only";

import type { AppRole } from "@/lib/roles";
import type { FaqInput, TeamMemberInput, TestimonialInput } from "@/lib/validation/content";
import { isValidRecordId } from "@/lib/validation/id";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";
import {
  deleteUnusedPublicImages,
  ensurePublicImageExists,
} from "@/server/services/public-file.service";

// Pengelolaan Testimoni, Tim, dan FAQ untuk admin (ADMIN & SUPER_ADMIN).
// Setiap fungsi memeriksa requireRole() di server dan mencatat perubahan ke ActivityLog.

export const CONTENT_MANAGERS: readonly AppRole[] = ["ADMIN", "SUPER_ADMIN"];

export class ContentAdminError extends Error {
  readonly code: "FORBIDDEN" | "NOT_FOUND" | "INVALID_INPUT";
  readonly field?: string;

  constructor(code: "FORBIDDEN" | "NOT_FOUND" | "INVALID_INPUT", message: string, field?: string) {
    super(message);
    this.code = code;
    this.field = field;
  }
}

async function requireContentManager() {
  const actor = await requireRole(CONTENT_MANAGERS, "/admin/konten");
  if (!CONTENT_MANAGERS.includes(actor.role)) {
    throw new ContentAdminError("FORBIDDEN", "Anda tidak berhak mengelola konten situs.");
  }
  return actor;
}

function assertValidIdOrThrow(value: unknown) {
  if (!isValidRecordId(value)) {
    throw new ContentAdminError("NOT_FOUND", "Data tidak ditemukan.");
  }
}

async function assertPhotoValid(photoId: string | null) {
  if (!photoId) return;
  const ok = await ensurePublicImageExists(photoId);
  if (!ok) {
    throw new ContentAdminError(
      "INVALID_INPUT",
      "Foto tidak ditemukan atau belum tersimpan sebagai gambar publik.",
      "photoId",
    );
  }
}

// ─────────────────────────────────────────────────────────────
// TESTIMONI
// ─────────────────────────────────────────────────────────────

export async function listAdminTestimonials() {
  await requireContentManager();

  return db.testimonial.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      clientName: true,
      clientRole: true,
      quote: true,
      rating: true,
      photoId: true,
      sortOrder: true,
      isActive: true,
      createdAt: true,
    },
  });
}

export async function createTestimonial(data: TestimonialInput, ipAddress: string | null = null) {
  const actor = await requireContentManager();
  await assertPhotoValid(data.photoId);

  return db.$transaction(async (tx) => {
    const created = await tx.testimonial.create({
      data,
      select: { id: true, isActive: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "testimonial.create",
        entityType: "Testimonial",
        entityId: created.id,
        ipAddress,
        metadata: { isActive: created.isActive },
      },
    });

    return created;
  });
}

export async function updateTestimonial(
  id: string,
  data: TestimonialInput,
  ipAddress: string | null = null,
) {
  const actor = await requireContentManager();
  assertValidIdOrThrow(id);

  const existing = await db.testimonial.findUnique({
    where: { id },
    select: { id: true, photoId: true },
  });
  if (!existing) throw new ContentAdminError("NOT_FOUND", "Testimoni tidak ditemukan.");
  await assertPhotoValid(data.photoId);

  const saved = await db.$transaction(async (tx) => {
    const updated = await tx.testimonial.update({
      where: { id },
      data,
      select: { id: true, isActive: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "testimonial.update",
        entityType: "Testimonial",
        entityId: updated.id,
        ipAddress,
        metadata: { isActive: updated.isActive },
      },
    });

    return updated;
  });
  await deleteUnusedPublicImages([existing.photoId]);
  return saved;
}

export async function deleteTestimonial(id: string, ipAddress: string | null = null) {
  const actor = await requireContentManager();
  assertValidIdOrThrow(id);

  const existing = await db.testimonial.findUnique({
    where: { id },
    select: { id: true, photoId: true },
  });
  if (!existing) throw new ContentAdminError("NOT_FOUND", "Testimoni tidak ditemukan.");

  await db.$transaction(async (tx) => {
    await tx.testimonial.delete({ where: { id } });
    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "testimonial.delete",
        entityType: "Testimonial",
        entityId: id,
        ipAddress,
      },
    });
  });
  await deleteUnusedPublicImages([existing.photoId]);
}

// ─────────────────────────────────────────────────────────────
// TIM
// ─────────────────────────────────────────────────────────────

export async function listAdminTeamMembers() {
  await requireContentManager();

  return db.teamMember.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      position: true,
      bio: true,
      photoId: true,
      sortOrder: true,
      isActive: true,
    },
  });
}

export async function createTeamMember(data: TeamMemberInput, ipAddress: string | null = null) {
  const actor = await requireContentManager();
  await assertPhotoValid(data.photoId);

  return db.$transaction(async (tx) => {
    const created = await tx.teamMember.create({
      data,
      select: { id: true, isActive: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "team.create",
        entityType: "TeamMember",
        entityId: created.id,
        ipAddress,
        metadata: { isActive: created.isActive },
      },
    });

    return created;
  });
}

export async function updateTeamMember(
  id: string,
  data: TeamMemberInput,
  ipAddress: string | null = null,
) {
  const actor = await requireContentManager();
  assertValidIdOrThrow(id);

  const existing = await db.teamMember.findUnique({
    where: { id },
    select: { id: true, photoId: true },
  });
  if (!existing) throw new ContentAdminError("NOT_FOUND", "Anggota tim tidak ditemukan.");
  await assertPhotoValid(data.photoId);

  const saved = await db.$transaction(async (tx) => {
    const updated = await tx.teamMember.update({
      where: { id },
      data,
      select: { id: true, isActive: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "team.update",
        entityType: "TeamMember",
        entityId: updated.id,
        ipAddress,
        metadata: { isActive: updated.isActive },
      },
    });

    return updated;
  });
  await deleteUnusedPublicImages([existing.photoId]);
  return saved;
}

export async function deleteTeamMember(id: string, ipAddress: string | null = null) {
  const actor = await requireContentManager();
  assertValidIdOrThrow(id);

  const existing = await db.teamMember.findUnique({
    where: { id },
    select: { id: true, photoId: true },
  });
  if (!existing) throw new ContentAdminError("NOT_FOUND", "Anggota tim tidak ditemukan.");

  await db.$transaction(async (tx) => {
    await tx.teamMember.delete({ where: { id } });
    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "team.delete",
        entityType: "TeamMember",
        entityId: id,
        ipAddress,
      },
    });
  });
  await deleteUnusedPublicImages([existing.photoId]);
}

// ─────────────────────────────────────────────────────────────
// FAQ
// ─────────────────────────────────────────────────────────────

export async function listAdminFaqs() {
  await requireContentManager();

  const [faqs, categories] = await Promise.all([
    db.faq.findMany({
      orderBy: [{ sortOrder: "asc" }, { question: "asc" }],
      select: {
        id: true,
        question: true,
        answer: true,
        categoryId: true,
        sortOrder: true,
        isActive: true,
      },
    }),
    db.serviceCategory.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
  ]);

  return { faqs, categories };
}

async function assertFaqCategoryValid(categoryId: string | null) {
  if (!categoryId) return;
  const cat = await db.serviceCategory.findUnique({
    where: { id: categoryId },
    select: { id: true },
  });
  if (!cat) {
    throw new ContentAdminError("INVALID_INPUT", "Kategori layanan tidak ditemukan.", "categoryId");
  }
}

export async function createFaq(data: FaqInput, ipAddress: string | null = null) {
  const actor = await requireContentManager();
  await assertFaqCategoryValid(data.categoryId);

  return db.$transaction(async (tx) => {
    const created = await tx.faq.create({
      data,
      select: { id: true, isActive: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "faq.create",
        entityType: "Faq",
        entityId: created.id,
        ipAddress,
        metadata: { isActive: created.isActive },
      },
    });

    return created;
  });
}

export async function updateFaq(id: string, data: FaqInput, ipAddress: string | null = null) {
  const actor = await requireContentManager();
  assertValidIdOrThrow(id);

  const existing = await db.faq.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new ContentAdminError("NOT_FOUND", "Pertanyaan FAQ tidak ditemukan.");
  await assertFaqCategoryValid(data.categoryId);

  return db.$transaction(async (tx) => {
    const updated = await tx.faq.update({
      where: { id },
      data,
      select: { id: true, isActive: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "faq.update",
        entityType: "Faq",
        entityId: updated.id,
        ipAddress,
        metadata: { isActive: updated.isActive },
      },
    });

    return updated;
  });
}

export async function deleteFaq(id: string, ipAddress: string | null = null) {
  const actor = await requireContentManager();
  assertValidIdOrThrow(id);

  const existing = await db.faq.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new ContentAdminError("NOT_FOUND", "Pertanyaan FAQ tidak ditemukan.");

  await db.$transaction(async (tx) => {
    await tx.faq.delete({ where: { id } });
    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "faq.delete",
        entityType: "Faq",
        entityId: id,
        ipAddress,
      },
    });
  });
}
