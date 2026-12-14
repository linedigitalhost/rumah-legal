// Seed data awal — idempoten (aman dijalankan berkali-kali).
//
// Pengembangan:  npm run db:seed
// Produksi:      docker compose exec app node seed.mjs   (lihat docs/DEPLOY.md)
//
// Aturan:
// - Data yang SUDAH ADA tidak ditimpa (agar perubahan admin tidak hilang),
//   kecuali SEED_FORCE_UPDATE=true.
// - Akun SUPER_ADMIN dibuat hanya bila SEED_SUPER_ADMIN_EMAIL diisi. Tanpa kata sandi:
//   pemilik menyetel sandi lewat "Lupa sandi" setelah fitur auth aktif (Tahap 2).

import { PrismaPg } from "@prisma/adapter-pg";

import { Prisma, PrismaClient } from "../src/generated/prisma/client";
import { PRICE_NOTE, articleCategories, categories, faqs, settings } from "./seed/data";

const force = process.env.SEED_FORCE_UPDATE === "true";

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL belum diatur.");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

type Counter = { created: number; updated: number; skipped: number };
const newCounter = (): Counter => ({ created: 0, updated: 0, skipped: 0 });

async function seedServices(db: PrismaClient) {
  const cat = newCounter();
  const pkg = newCounter();
  const req = newCounter();

  for (const [catIndex, c] of categories.entries()) {
    const categoryData = {
      name: c.name,
      kbli: c.kbli,
      summary: c.summary,
      description: c.description,
      icon: c.icon,
      sortOrder: catIndex,
    };
    const existingCategory = await db.serviceCategory.findUnique({ where: { slug: c.slug } });
    let categoryId: string;
    if (!existingCategory) {
      categoryId = (await db.serviceCategory.create({ data: { slug: c.slug, ...categoryData } }))
        .id;
      cat.created++;
    } else {
      categoryId = existingCategory.id;
      if (force) {
        await db.serviceCategory.update({ where: { id: categoryId }, data: categoryData });
        cat.updated++;
      } else cat.skipped++;
    }

    for (const [pkgIndex, p] of c.packages.entries()) {
      const packageData = {
        categoryId,
        name: p.name,
        summary: p.summary,
        description: p.description ?? null,
        priceFrom: p.priceFrom ?? 0,
        priceNote: p.priceNote ?? PRICE_NOTE,
        estimatedDays: p.estimatedDays ?? null,
        isFeatured: p.isFeatured ?? false,
        formSchema: (p.formSchema ?? []) as Prisma.InputJsonValue,
        sortOrder: pkgIndex,
      };
      const existingPackage = await db.servicePackage.findUnique({ where: { slug: p.slug } });
      let packageId: string;
      if (!existingPackage) {
        packageId = (await db.servicePackage.create({ data: { slug: p.slug, ...packageData } })).id;
        pkg.created++;
      } else {
        packageId = existingPackage.id;
        if (force) {
          await db.servicePackage.update({ where: { id: packageId }, data: packageData });
          pkg.updated++;
        } else pkg.skipped++;
      }

      for (const [reqIndex, r] of p.requirements.entries()) {
        const requirementData = {
          description: r.description ?? null,
          isRequired: r.isRequired ?? true,
          maxFiles: r.maxFiles ?? 1,
          sortOrder: reqIndex,
        };
        // Tidak ada kunci unik: dicocokkan berdasarkan paket + label
        const existingReq = await db.packageRequirement.findFirst({
          where: { packageId, label: r.label },
        });
        if (!existingReq) {
          await db.packageRequirement.create({
            data: { packageId, label: r.label, ...requirementData },
          });
          req.created++;
        } else if (force) {
          await db.packageRequirement.update({
            where: { id: existingReq.id },
            data: requirementData,
          });
          req.updated++;
        } else req.skipped++;
      }
    }
  }
  return { kategori: cat, paket: pkg, syarat: req };
}

async function seedFaqs(db: PrismaClient) {
  const count = newCounter();
  for (const [i, f] of faqs.entries()) {
    const existing = await db.faq.findFirst({ where: { question: f.question } });
    if (!existing) {
      await db.faq.create({ data: { ...f, sortOrder: i } });
      count.created++;
    } else if (force) {
      await db.faq.update({ where: { id: existing.id }, data: { answer: f.answer, sortOrder: i } });
      count.updated++;
    } else count.skipped++;
  }
  return count;
}

async function seedArticleCategories(db: PrismaClient) {
  const count = newCounter();
  for (const a of articleCategories) {
    const existing = await db.articleCategory.findUnique({ where: { slug: a.slug } });
    if (!existing) {
      await db.articleCategory.create({ data: a });
      count.created++;
    } else count.skipped++;
  }
  return count;
}

async function seedSettings(db: PrismaClient) {
  const count = newCounter();
  for (const [key, value] of Object.entries(settings)) {
    const existing = await db.setting.findUnique({ where: { key } });
    if (!existing) {
      await db.setting.create({ data: { key, value: value as Prisma.InputJsonValue } });
      count.created++;
    } else if (force) {
      await db.setting.update({ where: { key }, data: { value: value as Prisma.InputJsonValue } });
      count.updated++;
    } else count.skipped++;
  }
  return count;
}

async function seedSuperAdmin(db: PrismaClient) {
  const email = process.env.SEED_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  if (!email) return "dilewati (SEED_SUPER_ADMIN_EMAIL kosong)";

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.role !== "SUPER_ADMIN") {
      await db.user.update({ where: { id: existing.id }, data: { role: "SUPER_ADMIN" } });
      return `peran ${email} dinaikkan ke SUPER_ADMIN`;
    }
    return `sudah ada (${email})`;
  }
  await db.user.create({
    data: { email, name: "Super Admin", role: "SUPER_ADMIN", emailVerified: false },
  });
  return `dibuat (${email}) — sandi disetel lewat "Lupa sandi" setelah Tahap 2`;
}

async function main() {
  const db = createClient();
  try {
    console.log(`[seed] mulai${force ? " (SEED_FORCE_UPDATE: data lama ditimpa)" : ""}`);
    const services = await seedServices(db);
    const result = {
      ...services,
      faq: await seedFaqs(db),
      kategoriArtikel: await seedArticleCategories(db),
      pengaturan: await seedSettings(db),
    };
    console.table(result);
    console.log(`[seed] super admin: ${await seedSuperAdmin(db)}`);
    console.log("[seed] selesai");
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("[seed] GAGAL:", error);
  process.exit(1);
});
