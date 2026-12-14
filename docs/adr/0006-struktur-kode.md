# ADR 0006 — Struktur Kode & Batas Lapisan

**Status:** Diterima · **Tanggal:** 2026-12-14

## Konteks
Tiga agent berbeda akan menulis kode. Tanpa batas lapisan yang jelas, logika bisnis dan pengecekan hak akses mudah tersebar dan tidak konsisten.

## Keputusan

```
src/
  app/                       # HANYA routing, layout, UI halaman
    (public)/  (auth)/  (client)/akun/  (admin)/admin/  api/
  components/
    ui/                      # shadcn — jangan ubah manual kecuali token
    shared/  public/  client/  admin/
  server/                    # HANYA dijalankan di server ("server-only")
    auth/                    # konfigurasi Better Auth, getSession, requireRole
    db.ts                    # satu instance PrismaClient
    services/                # logika bisnis: order.service.ts, lead.service.ts, ...
    storage/                 # StorageDriver + LocalStorageDriver
    email/                   # pengirim & template email
  lib/                       # aman untuk client & server
    validation/              # skema zod
    labels.ts  money.ts  dates.ts  utils.ts
  styles/
prisma/
  schema.prisma  migrations/  seed.ts
```

**Aturan alur:**
```
Halaman / Server Action / Route Handler
   → validasi input (zod)
   → panggil service (service memeriksa hak akses + aturan bisnis)
   → service memakai Prisma
```

1. Komponen dan halaman **tidak** memanggil Prisma langsung, kecuali query baca sederhana untuk halaman publik.
2. Setiap fungsi service yang mengubah data menerima `actor` (pengguna yang sedang login) dan memeriksa perannya sendiri.
3. Mutasi dari UI memakai **Server Actions**; Route Handler (`app/api`) hanya untuk webhook, unduh file, health check, dan auth.
4. File di `src/server/**` diawali `import "server-only"`.
5. Transisi status order **hanya** lewat `orderService.transition()` — tidak boleh `prisma.order.update({ status })` di tempat lain.

## Konsekuensi
- Review PR bisa fokus: perubahan aturan bisnis pasti ada di `src/server/services`.
- Test unit menyasar service, tanpa perlu merender UI.
