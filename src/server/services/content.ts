import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { db } from "@/server/db";

// Konten situs yang dikelola admin (testimoni, FAQ, ...). Sama seperti catalog.ts:
// panggil hanya dari komponen yang sudah `await connection()` di dalam <Suspense>.

export const CONTENT_TAG = "content";

export async function listTestimonials(limit = 6) {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("hours");

  return db.testimonial.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    take: limit,
    select: {
      id: true,
      clientName: true,
      clientRole: true,
      quote: true,
      rating: true,
      photoId: true,
    },
  });
}

export async function listTeamMembers() {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("hours");

  return db.teamMember.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true, position: true, bio: true, photoId: true },
  });
}

export async function listFaqs() {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("hours");

  return db.faq.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, question: true, answer: true },
  });
}
