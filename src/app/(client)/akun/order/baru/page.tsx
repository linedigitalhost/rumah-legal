import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, CheckCircle2, Clock, Download, FileText } from "lucide-react";

import { DynamicOrderForm } from "@/components/client/order/dynamic-order-form";
import { OrderStepper, type OrderWizardStep } from "@/components/client/order/order-stepper";
import { OrderSummaryStep, StartDraftButton } from "@/components/client/order/order-summary";
import { RequirementUploaderList } from "@/components/client/order/requirement-uploader";
import { Button } from "@/components/ui/button";
import { orderStatusLabels } from "@/lib/labels";
import { packagePriceLabel } from "@/lib/money";
import { isStaffRole } from "@/lib/roles";
import { requireUser } from "@/server/auth/session";
import {
  getClientOrderDraft,
  getPackageForOrderStart,
  listClientOrderStartData,
} from "@/server/services/order-form.service";

export const metadata: Metadata = { title: "Ajukan Order" };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Makassar",
});

type Props = PageProps<"/akun/order/baru">;

export default function NewOrderPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<p className="text-sm text-slate">Memuat pengajuan order…</p>}>
      <NewOrderContent searchParams={searchParams} />
    </Suspense>
  );
}

async function NewOrderContent({ searchParams }: Pick<Props, "searchParams">) {
  const { paket, draf, langkah, terkirim } = await searchParams;
  const nextQuery =
    typeof paket === "string" && paket.trim()
      ? `?paket=${encodeURIComponent(paket.trim())}`
      : typeof draf === "string" && draf.trim()
        ? `?draf=${encodeURIComponent(draf.trim())}`
        : "";
  const user = await requireUser(`/akun/order/baru${nextQuery}`);

  if (isStaffRole(user.role)) {
    return (
      <div className="space-y-4 rounded-lg border border-line bg-white p-6 md:p-8">
        <h1 className="heading-section text-2xl text-navy-900">Pengajuan Order Khusus Klien</h1>
        <p className="text-sm leading-relaxed text-slate">
          Akun internal tidak dapat membuat order layanan. Gunakan akun klien untuk menguji alur
          pengajuan order atau kelola data melalui dashboard admin.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="cta">
            <Link href="/admin">Buka Dashboard</Link>
          </Button>
          <Button asChild size="cta" variant="outline">
            <Link href="/akun">Kembali ke Akun</Link>
          </Button>
        </div>
      </div>
    );
  }

  const draftId = typeof draf === "string" ? draf.trim() : "";
  if (draftId) {
    const order = await getClientOrderDraft(draftId);
    if (!order) {
      return (
        <div className="space-y-4 rounded-lg border border-line bg-white p-6 md:p-8">
          <h1 className="heading-section text-2xl text-navy-900">Draf Order Tidak Ditemukan</h1>
          <p className="text-sm leading-relaxed text-slate">
            Draf order tidak tersedia atau tidak dapat diakses dari akun ini.
          </p>
          <Button asChild size="cta">
            <Link href="/akun/order/baru">Pilih Paket Layanan</Link>
          </Button>
        </div>
      );
    }

    if (order.status !== "DRAFT") {
      // Ringkasan sukses hanya tepat sesaat setelah pengajuan; selain itu tampilkan detail.
      if (terkirim !== "1" || order.status !== "SUBMITTED") {
        redirect(`/akun/order/${encodeURIComponent(order.code)}`);
      }
      const price = packagePriceLabel(order.priceSnapshot);
      return (
        <div className="space-y-6">
          <div className="space-y-4 rounded-lg border border-success/30 bg-white p-6 md:p-8">
            <div className="flex items-start gap-3">
              <CheckCircle2 aria-hidden className="mt-1 size-6 shrink-0 text-success" />
              <div className="space-y-1">
                <h1 className="heading-section text-2xl text-navy-900 sm:text-3xl">
                  Order Berhasil Diajukan
                </h1>
                <p className="text-sm text-slate">
                  Tim kami akan memeriksa kelengkapan data dan dokumen Anda sebelum memproses
                  pekerjaan.
                </p>
              </div>
            </div>

            <dl className="grid gap-4 rounded-md border border-line bg-ivory/60 p-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate">Kode Order</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-navy-900">
                  {order.code}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate">Status</dt>
                <dd className="mt-0.5 text-sm font-medium text-success-text">
                  {orderStatusLabels[order.status]}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate">Layanan</dt>
                <dd className="mt-0.5 text-sm font-medium text-charcoal">
                  {order.packageNameSnapshot}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate">{price.prefix ?? "Biaya"}</dt>
                <dd className="mt-0.5 text-sm font-medium text-charcoal">{price.value}</dd>
              </div>
            </dl>

            {order.documents.length > 0 && (
              <div className="space-y-2">
                <h2 className="text-sm font-medium text-navy-900">Dokumen Terunggah</h2>
                <div className="flex flex-wrap gap-2">
                  {order.documents.map((doc) => (
                    <a
                      key={doc.id}
                      href={`/api/files/${doc.file.id}`}
                      className="inline-flex items-center gap-1.5 rounded border border-line bg-white px-3 py-1.5 text-xs text-navy-900 hover:border-navy-700"
                    >
                      <Download aria-hidden className="size-3.5" />
                      {doc.file.originalName}
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild size="cta">
                <Link href={`/akun/order/${encodeURIComponent(order.code)}`}>
                  Lihat Detail &amp; Progres Order
                </Link>
              </Button>
              <Button asChild size="cta" variant="outline-navy">
                <Link href="/akun/order">Semua Order Saya</Link>
              </Button>
              <Button asChild size="cta" variant="outline">
                <Link href="/akun/order/baru">Ajukan Order Lain</Link>
              </Button>
            </div>
          </div>
        </div>
      );
    }

    const step: OrderWizardStep =
      langkah === "dokumen" || langkah === "ringkasan" ? langkah : "formulir";

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link
              href="/akun/order/baru"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-navy-700 hover:underline sm:text-sm"
            >
              <ArrowLeft aria-hidden className="size-4" /> Semua Paket &amp; Draf Order
            </Link>
            <h1 className="heading-section mt-2 text-2xl text-navy-900 sm:text-3xl">
              {order.packageNameSnapshot}
            </h1>
            <p className="mt-1 text-sm text-slate">
              {order.pkg.category.name} · Kode Draf{" "}
              <span className="font-mono font-medium text-charcoal">{order.code}</span>
            </p>
          </div>
        </div>

        <OrderStepper activeStep={step} orderId={order.id} />

        {step === "formulir" && (
          <DynamicOrderForm
            orderId={order.id}
            fields={order.fields}
            initialValues={order.inputValues}
          />
        )}

        {step === "dokumen" && (
          <RequirementUploaderList
            orderId={order.id}
            requirements={order.pkg.requirements}
            documents={order.documents}
          />
        )}

        {step === "ringkasan" && (
          <OrderSummaryStep
            orderId={order.id}
            orderCode={order.code}
            categoryName={order.pkg.category.name}
            packageName={order.packageNameSnapshot}
            priceFrom={order.priceSnapshot}
            estimatedDays={order.pkg.estimatedDays}
            fields={order.fields}
            inputValues={order.inputValues}
            requirements={order.pkg.requirements}
            documents={order.documents}
          />
        )}
      </div>
    );
  }

  const startData = await listClientOrderStartData();
  const packageSlug = typeof paket === "string" ? paket.trim() : "";
  const selectedPkg = packageSlug ? await getPackageForOrderStart(packageSlug) : null;
  const matchingDrafts = selectedPkg
    ? startData.drafts.filter((item) => item.package.slug === selectedPkg.slug)
    : [];

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/akun"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-navy-700 hover:underline sm:text-sm"
        >
          <ArrowLeft aria-hidden className="size-4" /> Kembali ke Akun
        </Link>
        <h1 className="heading-section mt-2 text-2xl text-navy-900 sm:text-3xl">
          Ajukan Order Layanan
        </h1>
        <p className="mt-1 text-sm text-slate">
          Pilih layanan yang dibutuhkan, lengkapi formulir data, unggah dokumen persyaratan, lalu
          ajukan.
        </p>
      </div>

      <OrderStepper activeStep="paket" />

      {packageSlug && !selectedPkg && (
        <div
          role="status"
          className="rounded-md border border-warning/40 bg-warning-soft p-4 text-sm text-warning-text"
        >
          Paket layanan yang dipilih tidak tersedia atau sedang nonaktif. Silakan pilih layanan lain
          di bawah ini.
        </div>
      )}

      {selectedPkg && (
        <section
          aria-labelledby="selected-package-heading"
          className="space-y-5 rounded-lg border border-navy-900/20 bg-white p-6 md:p-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
            <div>
              <p className="text-xs tracking-wide text-gold-700 uppercase">
                {selectedPkg.category.name}
              </p>
              <h2 id="selected-package-heading" className="mt-1 text-2xl text-navy-900">
                {selectedPkg.name}
              </h2>
              <p className="mt-2 text-sm text-slate">{selectedPkg.summary}</p>
            </div>
            <div className="text-left sm:text-right">
              {(() => {
                const price = packagePriceLabel(selectedPkg.priceFrom);
                return (
                  <>
                    <p className="text-xs text-slate">{price.prefix ?? "Biaya"}</p>
                    <p className="font-heading text-2xl text-navy-900">{price.value}</p>
                  </>
                );
              })()}
              {selectedPkg.estimatedDays && (
                <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate">
                  <Clock aria-hidden className="size-3.5 text-gold-700" />
                  {selectedPkg.estimatedDays}
                </p>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-medium text-navy-900">Dokumen yang perlu disiapkan</h3>
            {selectedPkg.requirements.length === 0 ? (
              <p className="mt-1.5 text-sm text-slate">Tidak ada dokumen persyaratan khusus.</p>
            ) : (
              <ul className="mt-2 space-y-1.5 text-sm text-charcoal">
                {selectedPkg.requirements.map((req) => (
                  <li key={req.id} className="flex items-start gap-2">
                    <FileText aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-700" />
                    <span>
                      {req.label}
                      {!req.isRequired && (
                        <span className="ml-1 text-xs text-slate">(opsional)</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {matchingDrafts.length > 0 && (
            <div className="rounded-md border border-line bg-ivory p-4 text-sm">
              <p className="font-medium text-navy-900">
                Anda sudah memiliki draf untuk layanan ini:
              </p>
              <ul className="mt-2 space-y-2">
                {matchingDrafts.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs text-charcoal">{item.code}</span>
                    <Link
                      href={`/akun/order/baru?draf=${encodeURIComponent(item.id)}`}
                      className="text-xs font-medium text-navy-700 hover:underline"
                    >
                      Lanjutkan Draf →
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Link href="/akun/order/baru" className="text-sm text-navy-700 hover:underline">
              Pilih paket layanan lain
            </Link>
            <StartDraftButton packageId={selectedPkg.id} />
          </div>
        </section>
      )}

      {startData.drafts.length > 0 && (
        <section aria-labelledby="saved-drafts-heading" className="space-y-3">
          <h2 id="saved-drafts-heading" className="text-lg font-medium text-navy-900">
            Draf Order Tersimpan
          </h2>
          <ul className="divide-y divide-line rounded-lg border border-line bg-white">
            {startData.drafts.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5"
              >
                <div>
                  <p className="font-medium text-navy-900">{item.packageNameSnapshot}</p>
                  <p className="mt-0.5 text-xs text-slate">
                    <span className="font-mono">{item.code}</span> · {item.package.category.name} ·
                    Diperbarui {dateFormat.format(item.updatedAt)} WITA
                  </p>
                </div>
                <Button asChild size="sm" variant="outline-navy">
                  <Link href={`/akun/order/baru?draf=${encodeURIComponent(item.id)}`}>
                    Lanjutkan Draf
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!selectedPkg && (
        <section aria-labelledby="catalog-picker-heading" className="space-y-6">
          <h2 id="catalog-picker-heading" className="text-lg font-medium text-navy-900">
            Pilih Layanan
          </h2>
          {startData.categories.map((cat) => (
            <div key={cat.id} className="space-y-3">
              <div>
                <h3 className="text-base font-semibold text-navy-900">{cat.name}</h3>
                <p className="text-xs text-slate">{cat.summary}</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {cat.packages.map((pkg) => {
                  const price = packagePriceLabel(pkg.priceFrom);
                  return (
                    <div
                      key={pkg.id}
                      className="flex flex-col justify-between gap-4 rounded-lg border border-line bg-white p-5"
                    >
                      <div className="space-y-2">
                        <h4 className="font-medium text-navy-900">{pkg.name}</h4>
                        <p className="text-xs leading-relaxed text-slate">{pkg.summary}</p>
                        <div className="pt-1 text-xs text-charcoal">
                          <span className="font-medium">
                            {price.prefix ? `${price.prefix} ` : ""}
                            {price.value}
                          </span>
                          {pkg.estimatedDays && (
                            <span className="text-slate"> · {pkg.estimatedDays}</span>
                          )}
                        </div>
                        <p className="text-xs text-slate">
                          {pkg._count.requirements} dokumen wajib
                        </p>
                      </div>
                      <StartDraftButton
                        packageId={pkg.id}
                        label="Pilih Paket Ini"
                        variant="outline-navy"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
