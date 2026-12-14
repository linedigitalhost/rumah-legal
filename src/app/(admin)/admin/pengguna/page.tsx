import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Search, ShieldCheck, UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Role } from "@/generated/prisma/enums";
import { roleBadgeClasses } from "@/lib/admin-labels";
import { roleLabels } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { ALL_ROLES } from "@/lib/validation/user";
import { requireRole } from "@/server/auth/session";
import { listAdminUsers, USER_MANAGERS } from "@/server/services/user-admin.service";

export const metadata: Metadata = { title: "Kelola Pengguna" };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeZone: "Asia/Makassar",
});

type Props = PageProps<"/admin/pengguna">;

function buildUsersHref(params: { role?: string; status?: string; q?: string; page?: number }) {
  const sp = new URLSearchParams();
  if (params.role) sp.set("role", params.role);
  if (params.status) sp.set("status", params.status);
  if (params.q) sp.set("q", params.q);
  if (params.page && params.page > 1) sp.set("page", String(params.page));
  const qs = sp.toString();
  return qs ? `/admin/pengguna?${qs}` : "/admin/pengguna";
}

export default function AdminUsersPage({ searchParams }: Props) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="heading-section text-3xl text-navy-900">Kelola Pengguna</h1>
          <p className="mt-1.5 text-sm text-slate">
            Kelola akun staf internal, peran hak akses, status aktif, dan akun klien.
          </p>
        </div>
        <Button asChild size="cta">
          <Link href="/admin/pengguna/baru">
            <UserPlus aria-hidden className="size-4" />
            Tambah Staf
          </Link>
        </Button>
      </div>

      <Suspense fallback={<p className="text-sm text-slate">Memuat daftar pengguna…</p>}>
        <UsersContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function UsersContent({ searchParams }: { searchParams: Props["searchParams"] }) {
  await requireRole(USER_MANAGERS, "/admin/pengguna");
  const query = await searchParams;

  const rawRole = typeof query.role === "string" ? query.role : "";
  const role = (ALL_ROLES as readonly string[]).includes(rawRole) ? (rawRole as Role) : null;
  const rawStatus = typeof query.status === "string" ? query.status : "";
  const status = rawStatus === "active" || rawStatus === "inactive" ? rawStatus : null;
  const q = typeof query.q === "string" ? query.q.trim() : "";
  const rawPage = typeof query.page === "string" ? Number.parseInt(query.page, 10) : 1;
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const data = await listAdminUsers({ role, status, q, page });
  const hasFilters = Boolean(role || status || q);

  const tabOrder: readonly Role[] = ["SUPER_ADMIN", "ADMIN", "DIRECTOR", "STAFF", "CLIENT"];

  return (
    <>
      <nav aria-label="Filter peran pengguna" className="flex flex-wrap gap-2">
        <Link
          href={buildUsersHref({ status: status ?? undefined, q })}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
            !role
              ? "border-navy-900 bg-navy-900 font-medium text-ivory"
              : "border-line bg-white text-charcoal hover:bg-ivory",
          )}
        >
          Semua
          <span className="tabular-nums opacity-80">{data.totalAll}</span>
        </Link>
        {tabOrder.map((r) => {
          const active = role === r;
          return (
            <Link
              key={r}
              href={buildUsersHref({ role: r, status: status ?? undefined, q })}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                active
                  ? "border-navy-900 bg-navy-900 font-medium text-ivory"
                  : "border-line bg-white text-charcoal hover:bg-ivory",
              )}
            >
              {roleLabels[r]}
              <span className="tabular-nums opacity-80">{data.roleCounts[r]}</span>
            </Link>
          );
        })}
      </nav>

      <form
        method="get"
        action="/admin/pengguna"
        className="grid gap-3 rounded-lg border border-line bg-white p-4 sm:grid-cols-[1fr_12rem_auto]"
      >
        {role && <input type="hidden" name="role" value={role} />}
        <div className="relative">
          <label htmlFor="user-q" className="sr-only">
            Cari nama, email, atau telepon
          </label>
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate"
          />
          <input
            id="user-q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Cari nama, email, atau nomor telepon…"
            className="block w-full rounded-md border border-line bg-white py-2 pr-3 pl-9 text-sm text-charcoal placeholder:text-slate focus:border-gold-500 focus:ring-3 focus:ring-gold-500/25 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="user-status-filter" className="sr-only">
            Filter status akun
          </label>
          <select
            id="user-status-filter"
            name="status"
            defaultValue={status ?? ""}
            className="block w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-charcoal focus:border-gold-500 focus:ring-3 focus:ring-gold-500/25 focus:outline-none"
          >
            <option value="">Semua status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Button type="submit" size="lg" variant="outline-navy">
            Terapkan
          </Button>
          {hasFilters && (
            <Button asChild size="lg" variant="ghost">
              <Link href="/admin/pengguna">Reset</Link>
            </Button>
          )}
        </div>
      </form>

      <section
        aria-label="Daftar pengguna"
        className="overflow-hidden rounded-lg border border-line bg-white"
      >
        {data.users.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate">
            {hasFilters
              ? "Tidak ada pengguna yang cocok dengan filter saat ini."
              : "Belum ada pengguna terdaftar."}
          </div>
        ) : (
          <>
            <ul className="divide-y divide-line md:hidden">
              {data.users.map((u) => (
                <li
                  key={u.id}
                  className={u.isActive ? "space-y-3 p-4" : "space-y-3 bg-ivory/40 p-4"}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/admin/pengguna/${u.id}`}
                        className="font-medium text-navy-900 hover:underline"
                      >
                        {u.name}
                      </Link>
                      <p className="mt-0.5 text-xs break-all text-slate">{u.email}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-xs font-medium",
                          roleBadgeClasses[u.role],
                        )}
                      >
                        {roleLabels[u.role]}
                      </span>
                      <StatusBadge isActive={u.isActive} />
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <dt className="text-slate">Keamanan</dt>
                      <dd className="mt-0.5 text-charcoal">
                        {u.twoFactorEnabled ? "2FA aktif" : "2FA belum aktif"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate">Terdaftar</dt>
                      <dd className="mt-0.5 text-charcoal tabular-nums">
                        {dateFormat.format(u.createdAt)}
                      </dd>
                    </div>
                  </dl>

                  <div>
                    <Button asChild size="sm" variant="outline-navy">
                      <Link href={`/admin/pengguna/${u.id}`}>Kelola</Link>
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
                      Pengguna
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                      Peran
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                      Keamanan
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                      Terdaftar
                    </th>
                    <th scope="col" className="px-5 py-3 text-right font-medium">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.users.map((u) => (
                    <tr key={u.id} className={u.isActive ? undefined : "bg-ivory/40"}>
                      <td className="px-5 py-4 align-top">
                        <Link
                          href={`/admin/pengguna/${u.id}`}
                          className="font-medium text-navy-900 hover:underline"
                        >
                          {u.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate">{u.email}</p>
                        {u.phone && (
                          <p className="mt-0.5 text-xs text-slate tabular-nums">{u.phone}</p>
                        )}
                      </td>
                      <td className="px-4 py-4 align-top whitespace-nowrap">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-xs font-medium",
                            roleBadgeClasses[u.role],
                          )}
                        >
                          {roleLabels[u.role]}
                        </span>
                      </td>
                      <td className="px-4 py-4 align-top text-xs">
                        <span
                          className={
                            u.twoFactorEnabled
                              ? "inline-flex items-center gap-1 font-medium text-success-text"
                              : "text-slate"
                          }
                        >
                          {u.twoFactorEnabled && <ShieldCheck aria-hidden className="size-3.5" />}
                          {u.twoFactorEnabled ? "2FA aktif" : "2FA belum aktif"}
                        </span>
                        <span className="mt-0.5 block text-slate">
                          {u.emailVerified ? "Email terverifikasi" : "Menunggu setel sandi"}
                        </span>
                      </td>
                      <td className="px-4 py-4 align-top whitespace-nowrap">
                        <StatusBadge isActive={u.isActive} />
                      </td>
                      <td className="px-4 py-4 align-top whitespace-nowrap text-slate tabular-nums">
                        {dateFormat.format(u.createdAt)}
                      </td>
                      <td className="px-5 py-4 text-right align-top whitespace-nowrap">
                        <Button asChild size="sm" variant="outline-navy">
                          <Link href={`/admin/pengguna/${u.id}`}>Kelola</Link>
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
            Halaman {data.page} dari {data.totalPages} ({data.totalFiltered} pengguna)
          </p>
          <div className="flex items-center gap-2">
            {data.page > 1 ? (
              <Button asChild size="sm" variant="outline-navy">
                <Link
                  href={buildUsersHref({
                    role: role ?? undefined,
                    status: status ?? undefined,
                    q,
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
                  href={buildUsersHref({
                    role: role ?? undefined,
                    status: status ?? undefined,
                    q,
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

function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <span
      className={
        isActive
          ? "rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-medium text-success-text"
          : "rounded-full bg-sand px-2.5 py-0.5 text-xs font-medium text-slate"
      }
    >
      {isActive ? "Aktif" : "Nonaktif"}
    </span>
  );
}
