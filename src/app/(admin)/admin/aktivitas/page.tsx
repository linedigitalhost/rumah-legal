import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { roleLabels } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { requireRole } from "@/server/auth/session";
import { AUDIT_VIEWERS, listActivityLogs } from "@/server/services/audit";

export const metadata: Metadata = { title: "Log Aktivitas" };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "medium",
  timeZone: "Asia/Makassar",
});

const ACTION_LABELS: Record<string, string> = {
  "order.create": "Membuat draf order",
  "order.update_form": "Menyimpan data formulir order",
  "order.status_change": "Mengubah status order",
  "order.assign": "Menugaskan penanggung jawab order",
  "order.add_note": "Menambah catatan internal order",
  "document.upload": "Mengunggah dokumen order",
  "document.archive": "Mengarsipkan dokumen order",
  "document.download": "Mengunduh dokumen order",
  "auth.signup": "Pendaftaran akun klien",
  "auth.email_verified": "Verifikasi email akun",
  "auth.signin_success": "Login berhasil",
  "auth.signin_2fa_challenge": "Tantangan verifikasi 2FA",
  "auth.signin_failed": "Percobaan login gagal",
  "auth.2fa_success": "Verifikasi 2FA berhasil",
  "auth.2fa_failed": "Verifikasi 2FA gagal",
  "auth.2fa_enabled": "Mengaktifkan 2FA",
  "auth.2fa_setup_failed": "Aktivasi 2FA gagal",
  "auth.password_reset_requested": "Permintaan setel ulang sandi",
  "auth.password_reset": "Menyetel kata sandi",
  "auth.signout": "Keluar dari akun",
  "user.create": "Membuat akun staf",
  "user.update": "Memperbarui profil pengguna",
  "user.change_role": "Mengubah peran pengguna",
  "user.activate": "Mengaktifkan akun pengguna",
  "user.deactivate": "Menonaktifkan akun pengguna",
  "user.send_password_reset": "Mengirim ulang tautan setel sandi",
  "user.revoke_sessions": "Mencabut seluruh sesi aktif",
  "lead.update": "Memperbarui tindak lanjut lead",
  "lead.create_manual": "Mencatat lead manual",
  "category.update": "Memperbarui kategori layanan",
  "package.create": "Menambah paket layanan",
  "package.update": "Memperbarui paket layanan",
  "package.update_price": "Memperbarui harga paket layanan",
  "package.activate": "Mengaktifkan paket layanan",
  "package.deactivate": "Menonaktifkan paket layanan",
  "package_requirement.create": "Menambah syarat dokumen paket",
  "package_requirement.update": "Memperbarui syarat dokumen paket",
  "package_requirement.delete": "Menghapus syarat dokumen paket",
  "file.upload_public": "Mengunggah gambar konten publik",
  "article.create": "Membuat artikel",
  "article.update": "Memperbarui artikel",
  "article.publish": "Menerbitkan artikel",
  "article.unpublish": "Mengembalikan artikel ke draf",
  "article_category.create": "Menambah kategori artikel",
  "article_category.update": "Memperbarui kategori artikel",
  "property.create": "Menambah listing properti",
  "property.update": "Memperbarui listing properti",
  "property.publish": "Menerbitkan listing properti",
  "property.unpublish": "Menarik listing properti ke draf",
  "property_image.add": "Menambah foto galeri properti",
  "property_image.update": "Memperbarui info foto properti",
  "property_image.remove": "Menghapus foto galeri properti",
  "testimonial.create": "Menambah testimoni klien",
  "testimonial.update": "Memperbarui testimoni klien",
  "testimonial.delete": "Menghapus testimoni klien",
  "team.create": "Menambah anggota tim",
  "team.update": "Memperbarui data anggota tim",
  "team.delete": "Menghapus anggota tim",
  "faq.create": "Menambah pertanyaan FAQ",
  "faq.update": "Memperbarui pertanyaan FAQ",
  "faq.delete": "Menghapus pertanyaan FAQ",
  "invoice.create": "Membuat draf invoice",
  "invoice.update": "Memperbarui draf invoice",
  "invoice.issue": "Menerbitkan invoice",
  "invoice.void": "Membatalkan (void) invoice",
  "invoice.download_pdf": "Mengunduh PDF invoice",
  "invoice.upload_proof": "Mengunggah bukti transfer pembayaran",
  "invoice.mark_paid": "Menandai invoice lunas",
  "invoice.reject_proof": "Menolak bukti transfer pembayaran",
  "invoice.download_proof": "Mengunduh bukti transfer pembayaran",
  "payment.bank_create": "Menambah rekening bank tujuan",
  "payment.bank_update": "Memperbarui rekening bank tujuan",
  "payment.bank_delete": "Menghapus rekening bank tujuan",
  "invoice.gateway_init": "Memulai pembayaran online Midtrans",
  "invoice.gateway_paid": "Pembayaran online dikonfirmasi webhook Midtrans",
  "invoice.gateway_failed": "Pembayaran online gagal/kedaluwarsa (Midtrans)",
  "invoice.gateway_webhook_rejected": "Menolak webhook pembayaran tidak cocok",
  "invoice.gateway_unexpected_payment": "Pembayaran gateway tidak terduga (periksa refund)",
  "invoice.gateway_webhook_ignored": "Mengabaikan webhook pembayaran pada status non-terbit",
  "booking_slot.create": "Membuka slot jadwal booking baru",
  "booking_slot.toggle": "Mengubah status keterbukaan slot booking",
  "booking.create": "Memesan jadwal konsultasi/survei",
  "booking.cancel": "Membatalkan pemesanan jadwal",
};

function formatActionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action;
}

function summarizeMetadata(raw: unknown): string | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const rec = raw as Record<string, unknown>;
  const parts: string[] = [];
  if (typeof rec.from === "string" && typeof rec.to === "string") {
    parts.push(`${rec.from} → ${rec.to}`);
  }
  if (typeof rec.kind === "string") parts.push(`jenis: ${rec.kind}`);
  if (typeof rec.method === "string") parts.push(`metode: ${rec.method}`);
  if (typeof rec.code === "string") parts.push(`kode: ${rec.code}`);
  return parts.length > 0 ? parts.join(" · ") : null;
}

type Props = PageProps<"/admin/aktivitas">;

export default function AdminActivityLogPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<p className="text-sm text-slate">Memuat log aktivitas…</p>}>
      <ActivityLogContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ActivityLogContent({ searchParams }: Pick<Props, "searchParams">) {
  await requireRole(AUDIT_VIEWERS, "/admin/aktivitas");
  const { entitas, q, page } = await searchParams;
  const entityType = typeof entitas === "string" ? entitas.trim() : "";
  const query = typeof q === "string" ? q.trim() : "";
  const pageNum = Math.max(1, Number.parseInt(typeof page === "string" ? page : "1", 10) || 1);

  const data = await listActivityLogs({ entityType, q: query, page: pageNum });

  function buildUrl(overrides: Record<string, string | null | undefined>) {
    const params = new URLSearchParams();
    const e = "entitas" in overrides ? overrides.entitas : entityType;
    const sq = "q" in overrides ? overrides.q : query;
    const sp = "page" in overrides ? overrides.page : null;
    if (e) params.set("entitas", e);
    if (sq) params.set("q", sq);
    if (sp && sp !== "1") params.set("page", sp);
    const qs = params.toString();
    return `/admin/aktivitas${qs ? `?${qs}` : ""}`;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-section text-3xl text-navy-900">Log Aktivitas Sistem</h1>
        <p className="mt-1 text-sm text-slate">
          Jejak audit perubahan akses, dokumen, order, dan autentikasi (tanpa data pribadi klien).
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href={buildUrl({ entitas: "", page: "1" })}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm",
            !entityType
              ? "border-navy-900 bg-navy-900 text-ivory"
              : "border-line bg-white text-charcoal hover:border-navy-700",
          )}
        >
          Semua
        </Link>
        {data.entityTypes.map((item) => {
          const active = entityType === item.entityType;
          return (
            <Link
              key={item.entityType}
              href={buildUrl({ entitas: item.entityType, page: "1" })}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm",
                active
                  ? "border-navy-900 bg-navy-900 text-ivory"
                  : "border-line bg-white text-charcoal hover:border-navy-700",
              )}
            >
              <span>{item.entityType}</span>
              <span
                className={cn(
                  "rounded px-1.5 py-0.5 text-[0.7rem]",
                  active ? "bg-gold-500 text-navy-900" : "bg-ivory text-slate",
                )}
              >
                {item.count}
              </span>
            </Link>
          );
        })}
      </div>

      <form action="/admin/aktivitas" method="get" className="flex flex-wrap gap-3">
        {entityType && <input type="hidden" name="entitas" value={entityType} />}
        <div className="relative min-w-[14rem] flex-1">
          <label htmlFor="audit-q" className="sr-only">
            Cari aksi, ID entitas, atau nama pelaku
          </label>
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate"
          />
          <input
            id="audit-q"
            name="q"
            type="search"
            defaultValue={query}
            placeholder="Cari aksi (order/document/auth), ID entitas, atau nama pelaku…"
            className="block w-full rounded-md border border-line bg-white py-2.5 pr-3.5 pl-9 text-sm text-charcoal placeholder:text-slate focus:border-gold-500 focus:ring-3 focus:ring-gold-500/25 focus:outline-none"
          />
        </div>
        <Button type="submit" size="cta" variant="outline-navy">
          Cari
        </Button>
      </form>

      {data.logs.length === 0 ? (
        <div className="rounded-lg border border-line bg-white p-8 text-center text-sm text-slate">
          Tidak ada catatan aktivitas yang sesuai filter.
        </div>
      ) : (
        <>
          <ul className="space-y-3 lg:hidden">
            {data.logs.map((log) => {
              const meta = summarizeMetadata(log.metadata);
              return (
                <li key={log.id} className="space-y-1.5 rounded-lg border border-line bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate">
                    <span className="font-mono text-navy-900">{log.action}</span>
                    <span>{dateFormat.format(log.createdAt)} WITA</span>
                  </div>
                  <p className="text-sm font-medium text-charcoal">
                    {formatActionLabel(log.action)}
                  </p>
                  <p className="text-xs text-slate">
                    Pelaku:{" "}
                    {log.actor ? `${log.actor.name} (${roleLabels[log.actor.role]})` : "Sistem"} ·{" "}
                    {log.entityType} ({log.entityId})
                  </p>
                  {meta && <p className="text-xs text-charcoal">{meta}</p>}
                </li>
              );
            })}
          </ul>

          <div className="hidden overflow-hidden rounded-lg border border-line bg-white lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-ivory/70 text-xs text-slate uppercase">
                <tr>
                  <th className="px-4 py-3 font-medium">Waktu (WITA)</th>
                  <th className="px-4 py-3 font-medium">Aksi</th>
                  <th className="px-4 py-3 font-medium">Pelaku</th>
                  <th className="px-4 py-3 font-medium">Entitas</th>
                  <th className="px-4 py-3 font-medium">Ringkasan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.logs.map((log) => {
                  const meta = summarizeMetadata(log.metadata);
                  return (
                    <tr key={log.id} className="hover:bg-ivory/40">
                      <td className="px-4 py-3 text-xs whitespace-nowrap text-slate">
                        {dateFormat.format(log.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-charcoal">{formatActionLabel(log.action)}</p>
                        <p className="font-mono text-[0.7rem] text-slate">{log.action}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-charcoal">
                        {log.actor ? (
                          <span>
                            {log.actor.name}{" "}
                            <span className="text-slate">({roleLabels[log.actor.role]})</span>
                          </span>
                        ) : (
                          <span className="text-slate">Sistem / Anonim</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-charcoal">
                        <span>{log.entityType}</span>
                        <p className="font-mono text-[0.7rem] text-slate">{log.entityId}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate">{meta ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {data.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-slate">
              <span>
                Halaman {data.page} dari {data.totalPages} ({data.total} entri)
              </span>
              <div className="flex gap-2">
                {data.page > 1 && (
                  <Button asChild size="sm" variant="outline">
                    <Link href={buildUrl({ page: String(data.page - 1) })}>Sebelumnya</Link>
                  </Button>
                )}
                {data.page < data.totalPages && (
                  <Button asChild size="sm" variant="outline">
                    <Link href={buildUrl({ page: String(data.page + 1) })}>Berikutnya</Link>
                  </Button>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
