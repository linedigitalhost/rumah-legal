import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, Eye, Mail, MessageCircle, Phone, ShieldCheck } from "lucide-react";

import { LeadUpdateForm } from "@/components/admin/leads/lead-forms";
import { Paragraphs } from "@/components/shared/paragraphs";
import { Button } from "@/components/ui/button";
import type { LeadStatus } from "@/generated/prisma/enums";
import {
  formatLeadSource,
  leadStatusBadgeClasses,
  leadStatusLabels,
  leadWhatsappUrl,
} from "@/lib/admin-labels";
import { roleLabels } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { requireRole } from "@/server/auth/session";
import { getAdminLead, LEAD_VIEWERS } from "@/server/services/lead-admin.service";

export const metadata: Metadata = { title: "Detail Lead" };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Makassar",
});

const historyActionLabels: Record<string, string> = {
  "lead.update": "Memperbarui status dan penanggung jawab",
  "lead.update_status": "Mengubah status tindak lanjut",
  "lead.assign": "Mengubah penanggung jawab",
  "lead.create_manual": "Mencatat lead manual",
};

type Props = PageProps<"/admin/lead/[id]">;

export default function AdminLeadDetailPage({ params, searchParams }: Props) {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/lead"
        className="inline-flex items-center gap-2 text-sm text-navy-700 hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Kembali ke daftar lead
      </Link>

      <Suspense fallback={<p className="text-sm text-slate">Memuat detail lead…</p>}>
        <LeadDetailContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function LeadDetailContent({
  params,
  searchParams,
}: {
  params: Props["params"];
  searchParams: Props["searchParams"];
}) {
  await requireRole(LEAD_VIEWERS, "/admin/lead");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const data = await getAdminLead(id);

  if (!data) {
    return (
      <div className="rounded-lg border border-line bg-white p-8">
        <h1 className="heading-section text-2xl text-navy-900">Lead tidak ditemukan</h1>
        <p className="mt-2 text-sm text-slate">Data lead yang Anda cari tidak tersedia.</p>
        <Button asChild size="cta" className="mt-6">
          <Link href="/admin/lead">Kembali ke Daftar Lead</Link>
        </Button>
      </div>
    );
  }

  const { lead, assignees, history, canManage } = data;
  const waHref = leadWhatsappUrl(
    lead.phone,
    `Halo ${lead.name}, kami dari PT Rumah Legal Indonesia menindaklanjuti permintaan konsultasi Anda.`,
  );

  return (
    <div className="space-y-6">
      {query.dibuat === "1" && (
        <div
          role="status"
          className="rounded-md border border-success/30 bg-success-soft p-4 text-sm text-success-text"
        >
          Lead baru berhasil dicatat.
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="heading-section text-3xl text-navy-900">{lead.name}</h1>
            <span
              className={cn(
                "rounded-full px-3 py-0.5 text-xs font-medium",
                leadStatusBadgeClasses[lead.status],
              )}
            >
              {leadStatusLabels[lead.status]}
            </span>
          </div>
          <p className="mt-1.5 text-sm text-slate tabular-nums">
            Sumber: {formatLeadSource(lead.source)} · Masuk {dateFormat.format(lead.createdAt)} WITA
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {waHref && (
            <Button asChild size="sm" variant="outline-navy">
              <a href={waHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle aria-hidden className="size-3.5" />
                Chat WhatsApp
              </a>
            </Button>
          )}
          <Button asChild size="sm" variant="outline-navy">
            <a href={`tel:${lead.phone}`}>
              <Phone aria-hidden className="size-3.5" />
              Telepon
            </a>
          </Button>
          {lead.email && (
            <Button asChild size="sm" variant="outline-navy">
              <a href={`mailto:${lead.email}`}>
                <Mail aria-hidden className="size-3.5" />
                Email
              </a>
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <section
            aria-labelledby="detail-kontak"
            className="rounded-lg border border-line bg-white p-6"
          >
            <h2 id="detail-kontak" className="text-xl text-navy-900">
              Informasi Calon Klien
            </h2>
            <dl className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate uppercase">Nomor telepon / WhatsApp</dt>
                <dd className="mt-1 font-medium text-charcoal tabular-nums">{lead.phone}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate uppercase">Email</dt>
                <dd className="mt-1 break-all text-charcoal">{lead.email ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate uppercase">Layanan yang diminati</dt>
                <dd className="mt-1 text-charcoal">{lead.serviceInterestLabel ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate uppercase">Penanggung jawab</dt>
                <dd className="mt-1 text-charcoal">
                  {lead.assignee
                    ? `${lead.assignee.name} (${roleLabels[lead.assignee.role]})`
                    : "Belum ditugaskan"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate uppercase">Persetujuan UU PDP</dt>
                <dd className="mt-1 inline-flex items-center gap-1.5 text-sm text-success-text tabular-nums">
                  <ShieldCheck aria-hidden className="size-4 shrink-0" />
                  {dateFormat.format(lead.consentAt)} WITA
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate uppercase">Pembaruan terakhir</dt>
                <dd className="mt-1 text-charcoal tabular-nums">
                  {dateFormat.format(lead.updatedAt)} WITA
                </dd>
              </div>
            </dl>
          </section>

          <section
            aria-labelledby="pesan-kebutuhan"
            className="rounded-lg border border-line bg-white p-6"
          >
            <h2 id="pesan-kebutuhan" className="text-xl text-navy-900">
              Pesan & Kebutuhan
            </h2>
            <Paragraphs
              text={lead.message}
              className="mt-4 space-y-3 text-sm leading-relaxed text-charcoal"
            />
          </section>

          <section
            aria-labelledby="riwayat-lead"
            className="rounded-lg border border-line bg-white p-6"
          >
            <h2 id="riwayat-lead" className="text-xl text-navy-900">
              Riwayat Tindak Lanjut
            </h2>
            {history.length === 0 ? (
              <p className="mt-3 text-sm text-slate">Belum ada perubahan status atau penugasan.</p>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {history.map((item) => {
                  const meta =
                    item.metadata && typeof item.metadata === "object"
                      ? (item.metadata as Record<string, unknown>)
                      : null;
                  const prevStatus =
                    meta && typeof meta.previousStatus === "string"
                      ? leadStatusLabels[meta.previousStatus as LeadStatus]
                      : null;
                  const nextStatus =
                    meta && typeof meta.status === "string"
                      ? leadStatusLabels[meta.status as LeadStatus]
                      : null;

                  return (
                    <li key={item.id} className="py-3 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-navy-900">
                          {historyActionLabels[item.action] ?? item.action}
                        </span>
                        <span className="text-xs text-slate tabular-nums">
                          {dateFormat.format(item.createdAt)} WITA
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate">
                        Oleh{" "}
                        {item.actor
                          ? `${item.actor.name} (${roleLabels[item.actor.role]})`
                          : "Sistem"}
                        {prevStatus && nextStatus && prevStatus !== nextStatus
                          ? ` · Status: ${prevStatus} → ${nextStatus}`
                          : ""}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-8 lg:self-start">
          <div className="rounded-lg border border-line bg-white p-6">
            <h2 className="text-xl text-navy-900">Tindak Lanjut</h2>
            {canManage ? (
              <div className="mt-4">
                <LeadUpdateForm
                  leadId={lead.id}
                  currentStatus={lead.status}
                  currentAssigneeId={lead.assigneeId}
                  assignees={assignees}
                />
              </div>
            ) : (
              <div className="mt-4 flex items-start gap-3 rounded-md border border-line bg-ivory/60 p-4 text-sm text-slate">
                <Eye aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-700" />
                <span>
                  Peran Direksi memiliki akses lihat saja. Perubahan status dan penanggung jawab
                  dilakukan oleh Staf atau Admin.
                </span>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
