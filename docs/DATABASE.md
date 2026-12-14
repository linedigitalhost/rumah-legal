# Database — Ringkasan Skema

Sumber kebenaran: [prisma/schema.prisma](../prisma/schema.prisma) (25 model, divalidasi dengan Prisma 7).
Konvensi: [ADR 0005](adr/0005-konvensi-data.md).

## Relasi Inti

```mermaid
erDiagram
  User ||--o{ Order : "klien (OrderClient)"
  User ||--o{ Order : "petugas (OrderAssignee)"
  ServiceCategory ||--o{ ServicePackage : punya
  ServicePackage ||--o{ PackageRequirement : "syarat dokumen"
  ServicePackage ||--o{ Order : dipesan
  Order ||--o{ OrderStatusHistory : riwayat
  Order ||--o{ OrderDocument : dokumen
  Order ||--o{ OrderNote : "catatan internal"
  Order ||--o{ Invoice : tagihan
  OrderDocument ||--|| StoredFile : file
  PackageRequirement ||--o{ OrderDocument : memenuhi
  Property ||--o{ PropertyImage : galeri
  PropertyImage }o--|| StoredFile : file
  Article }o--|| User : penulis
  Lead }o--o| User : ditangani
```

## Kelompok Tabel

| Kelompok | Model | Dipakai di tahap |
|----------|-------|------------------|
| Autentikasi | `User`, `Session`, `Account`, `Verification`, `TwoFactor` | 2 |
| Layanan | `ServiceCategory`, `ServicePackage`, `PackageRequirement` | 0 (seed), 1, 2 |
| Order | `Order`, `OrderStatusHistory`, `OrderNote`, `OrderDocument`, `StoredFile`, `Counter` | 3 |
| Tagihan | `Invoice` | 5 |
| Lead | `Lead` | 1, 2 |
| Konten | `Article`, `ArticleCategory`, `Faq`, `Testimonial`, `TeamMember` | 1, 4 |
| Properti | `Property`, `PropertyImage` | 4 |
| Sistem | `ActivityLog`, `Setting` | 2, 3 |

## Catatan Penting

- `Order.packageNameSnapshot` dan `priceSnapshot` mengunci nama & harga saat order dibuat.
- `ServicePackage.formSchema` mendefinisikan field formulir dinamis tiap paket; `Order.formData` menyimpan jawabannya.
- `OrderNote` **internal** — tidak pernah dikirim ke portal klien. Catatan untuk klien ada di `OrderStatusHistory.note`.
- `Lead.consentAt` wajib diisi (persetujuan UU PDP).
- `Setting` menyimpan nomor WhatsApp, jam operasional, alamat kantor, dsb., supaya admin bisa mengubah tanpa deploy.
- Tabel auth mengikuti format Better Auth. Bila versi Better Auth yang dipasang di Tahap 2 meminta kolom lain, sesuaikan di task skema tersendiri.
- Belum ada tabel booking konsultasi (Tahap 5) — ditambahkan di task 5.5.
