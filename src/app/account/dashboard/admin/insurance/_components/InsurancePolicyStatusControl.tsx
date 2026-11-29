"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, ShieldAlert } from "lucide-react";

import {
  updateInsurancePolicyStatusAction,
  type UpdateInsurancePolicyStatusActionState,
} from "@/actions/admin/insurance/updateInsurancePolicyStatusAction";

import type { InsurancePolicyStatusDTO } from "@/lib/types/insurance/insurance-policy.dto";

type ManageableStatus = "DECLINED" | "CANCELLED";

type Props = {
  policyId: string;
  currentStatus: InsurancePolicyStatusDTO;
};

const initialState: UpdateInsurancePolicyStatusActionState = {
  status: "idle",
  message: "",
};

const statusLabels: Record<ManageableStatus, string> = {
  DECLINED: "Decline Policy",
  CANCELLED: "Cancel Policy",
};

function getAvailableStatuses(
  status: InsurancePolicyStatusDTO,
): ManageableStatus[] {
  switch (status) {
    case "PENDING_PAYMENT":
    case "PAYMENT_FAILED":
      return ["DECLINED", "CANCELLED"];

    case "ACTIVE":
      return ["CANCELLED"];

    default:
      return [];
  }
}

export default function InsurancePolicyStatusControl({
  policyId,
  currentStatus,
}: Props) {
  const router = useRouter();

  const [state, formAction, isPending] = useActionState(
    updateInsurancePolicyStatusAction,
    initialState,
  );

  const availableStatuses = getAvailableStatuses(currentStatus);

  const [selectedStatus, setSelectedStatus] =
    useState<ManageableStatus>("CANCELLED");

  const [decisionReason, setDecisionReason] = useState("");

  const isActiveCancellation = currentStatus === "ACTIVE";

  useEffect(() => {
    setSelectedStatus("CANCELLED");
    setDecisionReason("");
  }, [currentStatus]);

  useEffect(() => {
    if (state.status === "success") {
      router.refresh();
    }
  }, [state.status, router]);

  if (availableStatuses.length === 0) {
    return null;
  }

  const canSubmit = !isPending && decisionReason.trim().length > 0;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
          <ShieldAlert className="size-5" />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Policy Actions
          </h3>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Decline or cancel this insurance policy. A decision reason is
            required for either action.
          </p>
        </div>
      </div>

      <form action={formAction} className="mt-6 space-y-5">
        <input type="hidden" name="policyId" value={policyId} />

        <div className="space-y-2">
          <label
            htmlFor="policy-status"
            className="text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Policy action
          </label>

          <select
            id="policy-status"
            name="status"
            value={selectedStatus}
            onChange={(event) => {
              setSelectedStatus(event.target.value as ManageableStatus);
              setDecisionReason("");
            }}
            disabled={isPending}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {availableStatuses.map((status) => (
              <option key={status} value={status}>
                {statusLabels[status]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="decision-reason"
            className="text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            {selectedStatus === "DECLINED"
              ? "Reason for declining"
              : "Reason for cancellation"}

            <span className="ml-1 text-red-500">*</span>
          </label>

          <textarea
            id="decision-reason"
            name="decisionReason"
            value={decisionReason}
            onChange={(event) => setDecisionReason(event.target.value)}
            placeholder={
              selectedStatus === "DECLINED"
                ? "Explain why this policy cannot be approved..."
                : "Explain why this policy is being cancelled..."
            }
            required
            maxLength={1000}
            rows={4}
            disabled={isPending}
            className="w-full resize-y rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />

          <p className="text-right text-xs text-slate-400">
            {decisionReason.length}/1000 characters
          </p>
        </div>

        {isActiveCancellation ? (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-500/20 dark:bg-amber-500/5">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />

            <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">
              Cancelling an active policy ends its policy lifecycle. Any
              applicable refund must be handled separately.
            </p>
          </div>
        ) : (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-500/20 dark:bg-amber-500/5">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />

            <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">
              Policies with confirmed, pending-review or processing payments
              cannot be declined or cancelled until payment reconciliation is
              completed.
            </p>
          </div>
        )}

        {state.message && (
          <div
            className={`flex items-start gap-2 rounded-xl border p-3 ${
              state.status === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/5 dark:text-emerald-300"
                : "border-red-200 bg-red-50 text-red-800 dark:border-red-500/20 dark:bg-red-500/5 dark:text-red-300"
            }`}
          >
            {state.status === "success" ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            ) : (
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            )}

            <p className="text-sm leading-relaxed">{state.message}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
        >
          {isPending ? (
            <>
              <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white dark:border-slate-400/30 dark:border-t-slate-900" />
              Processing...
            </>
          ) : (
            statusLabels[selectedStatus]
          )}
        </button>
      </form>
    </section>
  );
}
