import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Eye, Plus, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { LeadStatus } from "@/generated/prisma/enums";
import { formatLeadSource, leadStatusBadgeClasses, leadStatusLabels } from "@/lib/admin-labels";
import { roleLabels } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { LEAD_STATUS_VALUES } from "@/lib/validation/lead";
import { requireRole } from "@/server/auth/session";
import { LEAD_VIEWERS, listAdminLeads } from "@/server/services/lead-admin.service";

export const metadata: Metadata = { title: "Kelola Lead" };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Makassar",
});

type Props = PageProps<"/admin/lead">;

function buildLeadHref(params: { status?: string; q?: string; assignee?: string; page?: number }) {
  const sp = new URLSearchParams();
  if (params.status) sp.set("status", params.status);
  if (params.q) sp.set("q", params.q);
  if (params.assignee) sp.set("assignee", params.assignee);
  if (params.page && params.page > 1) sp.set("page", String(params.page));
  const qs = sp.toString();
  return qs ? `/admin/lead?${qs}` : "/admin/lead";
}

export default function AdminLeadsPage({ searchParams }: Props) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<p className="text-sm text-slate">Memuat daftar lead…</p>}>
        <LeadsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function LeadsContent({ searchParams }: { searchParams: Props["searchParams"] }) {
  await requireRole(LEAD_VIEWERS, "/admin/lead");
  const query = await searchParams;

  const rawStatus = typeof query.status === "string" ? query.status : "";
  const status = (LEAD_STATUS_VALUES as readonly string[]).includes(rawStatus)
    ? (rawStatus as LeadStatus)
    : null;
  const q = typeof query.q === "string" ? query.q.trim() : "";
  const assignee = typeof query.assignee === "string" ? query.assignee : "";
  const rawPage = typeof query.page === "string" ? Number.parseInt(query.page, 10) : 1;
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const data = await listAdminLeads({ status, q, assignee, page });
  const hasFilters = Boolean(status || q || assignee);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="heading-section text-3xl text-navy-900">Kelola Lead</h1>
          <p className="mt-1.5 text-sm text-slate">
            Daftar calon klien dari form kontak dan kanal konsultasi lainnya.
          </p>
        </div>

        {data.canManage ? (
          <Button asChild size="cta">
            <Link href="/admin/lead/baru">
              <Plus aria-hidden className="size-4" />
              Catat Lead
            </Link>
          </Button>
        ) : (
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-medium text-slate">
            <Eye aria-hidden className="size-3.5 text-gold-700" />
            Mode lihat (Direksi)
          </span>
        )}
      </div>

      {/* Filter tab status */}
      <nav aria-label="Filter status lead" className="flex flex-wrap gap-2">
        <Link
          href={buildLeadHref({ q, assignee })}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
            !status
              ? "border-navy-900 bg-navy-900 font-medium text-ivory"
              : "border-line bg-white text-charcoal hover:bg-ivory",
          )}
        >
          Semua
          <span className="tabular-nums opacity-80">{data.totalAll}</span>
        </Link>
        {LEAD_STATUS_VALUES.map((st) => {
          const active = status === st;
          return (
            <Link
              key={st}
              href={buildLeadHref({ status: st, q, assignee })}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                active
                  ? "border-navy-900 bg-navy-900 font-medium text-ivory"
                  : "border-line bg-white text-charcoal hover:bg-ivory",
              )}
            >
              {leadStatusLabels[st]}
              <span className="tabular-nums opacity-80">{data.statusCounts[st]}</span>
            </Link>
          );
        })}
      </nav>

      {/* Pencarian & filter penanggung jawab */}
      <form
        method="get"
        action="/admin/lead"
        className="grid gap-3 rounded-lg border border-line bg-white p-4 sm:grid-cols-[1fr_14rem_auto]"
      >
        {status && <input type="hidden" name="status" value={status} />}
        <div className="relative">
          <label htmlFor="lead-q" className="sr-only">
            Cari nama, telepon, email, atau pesan
          </label>
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate"
          />
          <input
            id="lead-q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Cari nama, telepon, email, atau pesan…"
            className="block w-full rounded-md border border-line bg-white py-2 pr-3 pl-9 text-sm text-charcoal placeholder:text-slate focus:border-gold-500 focus:ring-3 focus:ring-gold-500/25 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="lead-assignee-filter" className="sr-only">
            Filter penanggung jawab
          </label>
          <select
            id="lead-assignee-filter"
            name="assignee"
            defaultValue={assignee}
            className="block w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-charcoal focus:border-gold-500 focus:ring-3 focus:ring-gold-500/25 focus:outline-none"
          >
            <option value="">Semua penanggung jawab</option>
            {data.canManage && <option value="me">Ditugaskan ke saya</option>}
            <option value="unassigned">Belum ditugaskan</option>
            {data.assignees.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({roleLabels[u.role]})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Button type="submit" size="lg" variant="outline-navy">
            Terapkan
          </Button>
          {hasFilters && (
            <Button asChild size="lg" variant="ghost">
              <Link href="/admin/lead">Reset</Link>
            </Button>
          )}
        </div>
      </form>

      {/* Daftar lead */}
      <section
        aria-label="Daftar lead"
        className="overflow-hidden rounded-lg border border-line bg-white"
      >
        {data.leads.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate">
            {hasFilters
              ? "Tidak ada lead yang cocok dengan filter saat ini."
              : "Belum ada lead yang masuk."}
          </div>
        ) : (
          <>
            <ul className="divide-y divide-line md:hidden">
              {data.leads.map((lead) => (
                <li key={lead.id} className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/admin/lead/${lead.id}`}
                        className="font-medium text-navy-900 hover:underline"
                      >
                        {lead.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate tabular-nums">{lead.phone}</p>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-medium",
                        leadStatusBadgeClasses[lead.status],
                      )}
                    >
                      {leadStatusLabels[lead.status]}
                    </span>
                  </div>

                  <dl className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <dt className="text-slate">Minat layanan</dt>
                      <dd className="mt-0.5 text-charcoal">{lead.serviceInterestLabel ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-slate">Sumber</dt>
                      <dd className="mt-0.5 text-charcoal">{formatLeadSource(lead.source)}</dd>
                    </div>
                    <div>
                      <dt className="text-slate">Penanggung jawab</dt>
                      <dd className="mt-0.5 text-charcoal">
                        {lead.assignee?.name ?? "Belum ditugaskan"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate">Diterima</dt>
                      <dd className="mt-0.5 text-charcoal tabular-nums">
                        {dateFormat.format(lead.createdAt)} WITA
                      </dd>
                    </div>
                  </dl>

                  <div>
                    <Button asChild size="sm" variant="outline-navy">
                      <Link href={`/admin/lead/${lead.id}`}>Lihat Detail</Link>
                    </Button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line text-xs text-slate uppercase">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-medium">
                      Calon Klien
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Minat Layanan
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                      Sumber
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                      Penanggung Jawab
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                      Diterima
                    </th>
                    <th scope="col" className="px-5 py-3 text-right font-medium">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.leads.map((lead) => (
                    <tr key={lead.id}>
                      <td className="px-5 py-4 align-top">
                        <Link
                          href={`/admin/lead/${lead.id}`}
                          className="font-medium text-navy-900 hover:underline"
                        >
                          {lead.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate tabular-nums">{lead.phone}</p>
                        {lead.email && (
                          <p className="mt-0.5 max-w-[14rem] truncate text-xs text-slate">
                            {lead.email}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4 align-top text-charcoal">
                        {lead.serviceInterestLabel ?? "—"}
                      </td>
                      <td className="px-4 py-4 align-top whitespace-nowrap text-slate">
                        {formatLeadSource(lead.source)}
                      </td>
                      <td className="px-4 py-4 align-top whitespace-nowrap">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-xs font-medium",
                            leadStatusBadgeClasses[lead.status],
                          )}
                        >
                          {leadStatusLabels[lead.status]}
                        </span>
                      </td>
                      <td className="px-4 py-4 align-top text-charcoal">
                        {lead.assignee?.name ?? (
                          <span className="text-slate">Belum ditugaskan</span>
                        )}
                      </td>
                      <td className="px-4 py-4 align-top whitespace-nowrap text-slate tabular-nums">
                        {dateFormat.format(lead.createdAt)} WITA
                      </td>
                      <td className="px-5 py-4 text-right align-top whitespace-nowrap">
                        <Button asChild size="sm" variant="outline-navy">
                          <Link href={`/admin/lead/${lead.id}`}>Detail</Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {data.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate">
          <p className="tabular-nums">
            Halaman {data.page} dari {data.totalPages} ({data.totalFiltered} lead)
          </p>
          <div className="flex items-center gap-2">
            {data.page > 1 ? (
              <Button asChild size="sm" variant="outline-navy">
                <Link
                  href={buildLeadHref({
                    status: status ?? undefined,
                    q,
                    assignee,
                    page: data.page - 1,
                  })}
                >
                  Sebelumnya
                </Link>
              </Button>
            ) : (
              <Button size="sm" variant="outline" disabled>
                Sebelumnya
              </Button>
            )}
            {data.page < data.totalPages ? (
              <Button asChild size="sm" variant="outline-navy">
                <Link
                  href={buildLeadHref({
                    status: status ?? undefined,
                    q,
                    assignee,
                    page: data.page + 1,
                  })}
                >
                  Berikutnya
                </Link>
              </Button>
            ) : (
              <Button size="sm" variant="outline" disabled>
                Berikutnya
              </Button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
