import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, MailCheck, ShieldCheck } from "lucide-react";

import { UpdateUserForm, UserSecurityActions } from "@/components/admin/users/user-forms";
import { Button } from "@/components/ui/button";
import type { Role } from "@/generated/prisma/enums";
import { roleBadgeClasses } from "@/lib/admin-labels";
import { roleLabels } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { requireRole } from "@/server/auth/session";
import { getAdminUser, USER_MANAGERS } from "@/server/services/user-admin.service";

export const metadata: Metadata = { title: "Detail Pengguna" };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Makassar",
});

const userActionLabels: Record<string, string> = {
  "user.create": "Menambahkan akun staf",
  "user.change_role": "Mengubah peran pengguna",
  "user.activate": "Mengaktifkan kembali akun",
  "user.deactivate": "Menonaktifkan akun",
  "user.update": "Memperbarui profil pengguna",
  "user.send_password_reset": "Mengirim tautan setel kata sandi",
  "user.revoke_sessions": "Mencabut semua sesi aktif",
};

type Props = PageProps<"/admin/pengguna/[id]">;

export default function AdminUserDetailPage({ params, searchParams }: Props) {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/pengguna"
        className="inline-flex items-center gap-2 text-sm text-navy-700 hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Kembali ke daftar pengguna
      </Link>

      <Suspense fallback={<p className="text-sm text-slate">Memuat data pengguna…</p>}>
        <UserDetailContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function UserDetailContent({
  params,
  searchParams,
}: {
  params: Props["params"];
  searchParams: Props["searchParams"];
}) {
  await requireRole(USER_MANAGERS, "/admin/pengguna");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const data = await getAdminUser(id);

  if (!data) {
    return (
      <div className="rounded-lg border border-line bg-white p-8">
        <h1 className="heading-section text-2xl text-navy-900">Pengguna tidak ditemukan</h1>
        <p className="mt-2 text-sm text-slate">Akun pengguna yang Anda cari tidak tersedia.</p>
        <Button asChild size="cta" className="mt-6">
          <Link href="/admin/pengguna">Kembali ke Daftar Pengguna</Link>
        </Button>
      </div>
    );
  }

  const { user, isSelf, isLastActiveSuperAdmin, history } = data;

  return (
    <div className="space-y-6">
      {query.dibuat === "1" && (
        <div
          role="status"
          className="rounded-md border border-success/30 bg-success-soft p-4 text-sm text-success-text"
        >
          Akun staf berhasil dibuat dan tautan penyetelan kata sandi telah dikirim ke{" "}
          <span className="font-medium">{user.email}</span>.
        </div>
      )}
      {query.dibuat === "tanpa-email" && (
        <div
          role="alert"
          className="rounded-md border border-warning/30 bg-warning-soft p-4 text-sm text-warning-text"
        >
          Akun staf berhasil dibuat, namun pengiriman email gagal. Gunakan tombol{" "}
          <span className="font-medium">Kirim Tautan Setel Sandi</span> di samping untuk mencoba
          lagi.
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="heading-section text-3xl text-navy-900">{user.name}</h1>
            <span
              className={cn(
                "rounded-full px-3 py-0.5 text-xs font-medium",
                roleBadgeClasses[user.role],
              )}
            >
              {roleLabels[user.role]}
            </span>
            <span
              className={
                user.isActive
                  ? "rounded-full bg-success-soft px-3 py-0.5 text-xs font-medium text-success-text"
                  : "rounded-full bg-sand px-3 py-0.5 text-xs font-medium text-slate"
              }
            >
              {user.isActive ? "Aktif" : "Nonaktif"}
            </span>
          </div>
          <p className="mt-1.5 text-sm text-slate">
            {user.email} · Terdaftar {dateFormat.format(user.createdAt)} WITA
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <section
            aria-labelledby="ringkasan-akun"
            className="rounded-lg border border-line bg-white p-6"
          >
            <h2 id="ringkasan-akun" className="text-xl text-navy-900">
              Ringkasan & Status Keamanan
            </h2>
            <dl className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate uppercase">Verifikasi email</dt>
                <dd className="mt-1 inline-flex items-center gap-1.5 text-sm text-charcoal">
                  <MailCheck
                    aria-hidden
                    className={cn(
                      "size-4",
                      user.emailVerified ? "text-success-text" : "text-slate",
                    )}
                  />
                  {user.emailVerified ? "Terverifikasi" : "Menunggu verifikasi / setel sandi"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate uppercase">Verifikasi dua langkah (2FA)</dt>
                <dd className="mt-1 inline-flex items-center gap-1.5 text-sm text-charcoal">
                  <ShieldCheck
                    aria-hidden
                    className={cn(
                      "size-4",
                      user.twoFactorEnabled ? "text-success-text" : "text-slate",
                    )}
                  />
                  {user.twoFactorEnabled ? "Aktif" : "Belum aktif"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate uppercase">Order & Lead terkait</dt>
                <dd className="mt-1 text-sm text-charcoal tabular-nums">
                  {user._count.ordersAsClient} order klien · {user._count.ordersAssigned} order
                  ditangani · {user._count.leadsAssigned} lead ditangani
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate uppercase">Pembaruan terakhir</dt>
                <dd className="mt-1 text-sm text-charcoal tabular-nums">
                  {dateFormat.format(user.updatedAt)} WITA
                </dd>
              </div>
            </dl>
          </section>

          <UpdateUserForm
            user={{
              id: user.id,
              name: user.name,
              phone: user.phone,
              role: user.role,
              isActive: user.isActive,
            }}
            isSelf={isSelf}
            isLastActiveSuperAdmin={isLastActiveSuperAdmin}
          />

          <section
            aria-labelledby="riwayat-pengguna"
            className="rounded-lg border border-line bg-white p-6"
          >
            <h2 id="riwayat-pengguna" className="text-xl text-navy-900">
              Riwayat Perubahan Akun
            </h2>
            {history.length === 0 ? (
              <p className="mt-3 text-sm text-slate">Belum ada catatan perubahan admin.</p>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {history.map((item) => {
                  const meta =
                    item.metadata && typeof item.metadata === "object"
                      ? (item.metadata as Record<string, unknown>)
                      : null;
                  const prevRole =
                    meta && typeof meta.previousRole === "string"
                      ? roleLabels[meta.previousRole as Role]
                      : null;
                  const nextRole =
                    meta && typeof meta.role === "string" ? roleLabels[meta.role as Role] : null;

                  return (
                    <li key={item.id} className="py-3 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-navy-900">
                          {userActionLabels[item.action] ?? item.action}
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
                        {prevRole && nextRole && prevRole !== nextRole
                          ? ` · Peran: ${prevRole} → ${nextRole}`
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
          <UserSecurityActions
            userId={user.id}
            isActive={user.isActive}
            isSelf={isSelf}
            activeSessions={user._count.sessions}
          />
        </aside>
      </div>
    </div>
  );
}
