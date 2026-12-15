"use client";

import { Building2, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import {
  createBankAccountAction,
  deleteBankAccountAction,
  updateBankAccountAction,
} from "@/app/(admin)/admin/pembayaran/actions";
import {
  FieldShell,
  fieldInputClass,
  SaveButton,
  ServiceNotice,
} from "@/components/admin/services/service-fields";
import { usePreservedActionState } from "@/components/admin/use-preserved-action";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BANK_ACCOUNT_LIMITS, type BankAccountItem } from "@/lib/validation/payment";
import { idleServiceForm } from "@/lib/validation/service";

export function BankAccountsManager({
  accounts,
  canManage,
}: {
  accounts: BankAccountItem[];
  canManage: boolean;
}) {
  return (
    <section
      aria-labelledby="bank-accounts-heading"
      className="space-y-5 rounded-lg border border-line bg-white p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <Building2 aria-hidden className="mt-0.5 size-5 shrink-0 text-gold-700" />
          <div>
            <h2 id="bank-accounts-heading" className="text-lg font-medium text-navy-900">
              Rekening Tujuan Transfer
            </h2>
            <p className="mt-0.5 text-xs text-slate">
              Hanya rekening berstatus aktif yang ditampilkan kepada klien pada invoice terbit.
            </p>
          </div>
        </div>
      </div>

      {accounts.length === 0 ? (
        <p className="rounded-md border border-dashed border-line bg-ivory/40 p-4 text-sm text-slate">
          Belum ada rekening tujuan transfer yang ditambahkan. Saat kosong, halaman tagihan klien
          menampilkan ajakan menghubungi admin sebelum melakukan transfer.
        </p>
      ) : (
        <div className="space-y-4">
          {accounts.map((acc) => (
            <BankAccountRow key={acc.id} account={acc} canManage={canManage} />
          ))}
        </div>
      )}

      {canManage && <AddBankAccountForm />}
    </section>
  );
}

function BankAccountRow({ account, canManage }: { account: BankAccountItem; canManage: boolean }) {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    updateBankAccountAction.bind(null, account.id),
    idleServiceForm,
  );
  const [deletePending, startDelete] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const err = state.errors ?? {};
  const v = state.values ?? {};
  const checked = v.isActive !== undefined ? v.isActive === "on" : account.isActive;

  function onDelete() {
    setDeleteError(null);
    startDelete(async () => {
      const res = await deleteBankAccountAction(account.id);
      if (!res.ok) setDeleteError(res.message ?? "Gagal menghapus rekening.");
    });
  }

  return (
    <div className="rounded-lg border border-line bg-ivory/30 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-navy-900">{account.bankName}</span>
            <span
              className={cn(
                "rounded px-2 py-0.5 text-xs font-medium",
                account.isActive
                  ? "bg-success-soft text-success-text"
                  : "border border-line bg-white text-slate",
              )}
            >
              {account.isActive ? "Aktif" : "Nonaktif"}
            </span>
          </div>
          <p className="font-mono text-sm font-medium text-charcoal tabular-nums">
            {account.accountNumber}
          </p>
          <p className="text-xs text-slate">
            a.n. {account.accountHolder}
            {account.branch ? ` · Cabang ${account.branch}` : ""}
          </p>
        </div>

        {canManage && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={deletePending}
            onClick={onDelete}
            className="text-danger hover:bg-danger-soft hover:text-danger"
          >
            <Trash2 aria-hidden className="size-3.5" />
            Hapus
          </Button>
        )}
      </div>

      {deleteError && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {deleteError}
        </p>
      )}

      {canManage && (
        <form
          action={action}
          onSubmit={onSubmit}
          noValidate
          className="mt-4 space-y-3 border-t border-line pt-4"
        >
          <ServiceNotice state={state} />

          <div className="grid gap-3 sm:grid-cols-2">
            <FieldShell
              id={`bank-name-${account.id}`}
              label="Nama Bank"
              required
              error={err.bankName}
            >
              <input
                id={`bank-name-${account.id}`}
                name="bankName"
                type="text"
                required
                maxLength={BANK_ACCOUNT_LIMITS.bankNameMax}
                defaultValue={v.bankName ?? account.bankName}
                aria-invalid={Boolean(err.bankName)}
                className={fieldInputClass}
              />
            </FieldShell>

            <FieldShell
              id={`bank-num-${account.id}`}
              label="Nomor Rekening"
              required
              error={err.accountNumber}
            >
              <input
                id={`bank-num-${account.id}`}
                name="accountNumber"
                type="text"
                required
                maxLength={BANK_ACCOUNT_LIMITS.accountNumberMax}
                defaultValue={v.accountNumber ?? account.accountNumber}
                aria-invalid={Boolean(err.accountNumber)}
                className={`${fieldInputClass} font-mono tabular-nums`}
              />
            </FieldShell>

            <FieldShell
              id={`bank-holder-${account.id}`}
              label="Atas Nama"
              required
              error={err.accountHolder}
            >
              <input
                id={`bank-holder-${account.id}`}
                name="accountHolder"
                type="text"
                required
                maxLength={BANK_ACCOUNT_LIMITS.accountHolderMax}
                defaultValue={v.accountHolder ?? account.accountHolder}
                aria-invalid={Boolean(err.accountHolder)}
                className={fieldInputClass}
              />
            </FieldShell>

            <FieldShell
              id={`bank-branch-${account.id}`}
              label="Cabang (Opsional)"
              error={err.branch}
            >
              <input
                id={`bank-branch-${account.id}`}
                name="branch"
                type="text"
                maxLength={BANK_ACCOUNT_LIMITS.branchMax}
                defaultValue={v.branch ?? account.branch ?? ""}
                aria-invalid={Boolean(err.branch)}
                className={fieldInputClass}
              />
            </FieldShell>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-charcoal">
              <input
                type="checkbox"
                name="isActive"
                defaultChecked={checked}
                className="size-4 rounded border-line text-navy-900 focus:ring-gold-500"
              />
              <span>Tampilkan rekening ini ke klien</span>
            </label>

            <SaveButton pending={pending} variant="outline-navy">
              Simpan Rekening
            </SaveButton>
          </div>
        </form>
      )}
    </div>
  );
}

function AddBankAccountForm() {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    createBankAccountAction,
    idleServiceForm,
  );
  const err = state.errors ?? {};
  const v = state.values ?? {};
  const defaultActive = v.isActive !== undefined ? v.isActive === "on" : true;

  return (
    <form
      key={state.savedAt ?? "new-bank-account"}
      action={action}
      onSubmit={onSubmit}
      noValidate
      className="space-y-4 rounded-lg border border-dashed border-line bg-ivory/40 p-5"
    >
      <div className="flex items-center gap-2">
        <Plus aria-hidden className="size-4 text-gold-700" />
        <h3 className="text-sm font-semibold text-navy-900">Tambah Rekening Tujuan</h3>
      </div>

      <ServiceNotice state={state} />

      <div className="grid gap-4 sm:grid-cols-2">
        <FieldShell id="new-bank-name" label="Nama Bank" required error={err.bankName}>
          <input
            id="new-bank-name"
            name="bankName"
            type="text"
            required
            maxLength={BANK_ACCOUNT_LIMITS.bankNameMax}
            defaultValue={v.bankName ?? ""}
            placeholder="Misal: Bank Mandiri / BCA"
            aria-invalid={Boolean(err.bankName)}
            className={fieldInputClass}
          />
        </FieldShell>

        <FieldShell id="new-bank-num" label="Nomor Rekening" required error={err.accountNumber}>
          <input
            id="new-bank-num"
            name="accountNumber"
            type="text"
            required
            maxLength={BANK_ACCOUNT_LIMITS.accountNumberMax}
            defaultValue={v.accountNumber ?? ""}
            placeholder="Misal: 0310012345678"
            aria-invalid={Boolean(err.accountNumber)}
            className={`${fieldInputClass} font-mono tabular-nums`}
          />
        </FieldShell>

        <FieldShell id="new-bank-holder" label="Atas Nama" required error={err.accountHolder}>
          <input
            id="new-bank-holder"
            name="accountHolder"
            type="text"
            required
            maxLength={BANK_ACCOUNT_LIMITS.accountHolderMax}
            defaultValue={v.accountHolder ?? ""}
            placeholder="PT Rumah Legal Indonesia"
            aria-invalid={Boolean(err.accountHolder)}
            className={fieldInputClass}
          />
        </FieldShell>

        <FieldShell id="new-bank-branch" label="Cabang (Opsional)" error={err.branch}>
          <input
            id="new-bank-branch"
            name="branch"
            type="text"
            maxLength={BANK_ACCOUNT_LIMITS.branchMax}
            defaultValue={v.branch ?? ""}
            placeholder="Misal: KC Banjarmasin"
            aria-invalid={Boolean(err.branch)}
            className={fieldInputClass}
          />
        </FieldShell>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-charcoal">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={defaultActive}
            className="size-4 rounded border-line text-navy-900 focus:ring-gold-500"
          />
          <span>Langsung aktif untuk transfer klien</span>
        </label>

        <SaveButton pending={pending}>Tambah Rekening</SaveButton>
      </div>
    </form>
  );
}
