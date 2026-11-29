"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  LoaderCircle,
  Wallet,
} from "lucide-react";

import {
  settleInsuranceClaimAction,
  type SettleInsuranceClaimActionState,
} from "@/actions/admin/insurance/settleInsuranceClaimAction";

import type { InsuranceClaimDetailsDTO } from "@/lib/types/insurance/insurance-claim-details.dto";

type InsuranceClaimSettlementControlProps = {
  claim: InsuranceClaimDetailsDTO;
};

const initialState: SettleInsuranceClaimActionState = {
  status: "idle",
  message: "",
};

function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function InsuranceClaimSettlementControl({
  claim,
}: InsuranceClaimSettlementControlProps) {
  const router = useRouter();

  const [settledAmount, setSettledAmount] = useState(
    claim.approvedAmount?.toString() ?? "",
  );
  const [settlementReference, setSettlementReference] = useState("");

  const [state, formAction, isPending] = useActionState(
    settleInsuranceClaimAction,
    initialState,
  );

  useEffect(() => {
    if (state.status === "success") {
      router.refresh();
    }
  }, [state.status, router]);

  if (claim.status !== "APPROVED" || claim.approvedAmount === null) {
    return null;
  }

  const isAmountValid =
    settledAmount.trim() !== "" &&
    Number.isFinite(Number(settledAmount)) &&
    Number(settledAmount) === claim.approvedAmount;

  const isReferenceValid = settlementReference.trim().length > 0;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
          <Wallet className="h-5 w-5" />
        </div>

        <div>
          <h2 className="font-semibold text-slate-900 dark:text-white">
            Claim settlement
          </h2>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Record the verified payout for this approved claim.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Approved amount
          </p>

          <p className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
            {formatMoney(claim.approvedAmount, claim.currency)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Claim reference
          </p>

          <p className="mt-2 break-all text-sm font-semibold text-slate-900 dark:text-white">
            {claim.claimReference}
          </p>
        </div>
      </div>

      <form action={formAction} className="mt-5 space-y-4">
        <input type="hidden" name="claimId" value={claim.id} />

        <div className="space-y-2">
          <label
            htmlFor={`settlement-reference-${claim.id}`}
            className="text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            External settlement reference
          </label>

          <input
            id={`settlement-reference-${claim.id}`}
            type="text"
            name="settlementReference"
            value={settlementReference}
            onChange={(event) => setSettlementReference(event.target.value)}
            maxLength={120}
            placeholder="Enter bank transfer or payment reference"
            required
            disabled={isPending}
            autoComplete="off"
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/10 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Enter the reference from the successfully completed external
            transfer.
          </p>
        </div>

        <div className="space-y-2">
          <label
            htmlFor={`settled-amount-${claim.id}`}
            className="text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Settlement amount ({claim.currency})
          </label>

          <input
            id={`settled-amount-${claim.id}`}
            type="number"
            name="settledAmount"
            min="0.01"
            max={claim.approvedAmount}
            step="0.01"
            value={settledAmount}
            onChange={(event) => setSettledAmount(event.target.value)}
            required
            disabled={isPending}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/10 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />

          <p className="text-xs text-slate-500 dark:text-slate-400">
            The settlement amount must exactly match the approved amount.
          </p>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />

          <p>
            Only record settlement after the actual payout has been successfully
            completed and verified. This action does not transfer funds.
          </p>
        </div>

        {state.message && (
          <div
            role="status"
            className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${
              state.status === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300"
                : "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300"
            }`}
          >
            {state.status === "success" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            )}

            <p>{state.message}</p>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isPending || !isAmountValid || !isReferenceValid}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? (
              <>
                <LoaderCircle className="h-4 w-4 animate-spin" />
                Recording settlement...
              </>
            ) : (
              "Confirm settlement"
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
