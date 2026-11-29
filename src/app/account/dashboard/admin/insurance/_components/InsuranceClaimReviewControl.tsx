"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  LoaderCircle,
} from "lucide-react";

import {
  updateInsuranceClaimStatusAction,
  type UpdateInsuranceClaimStatusActionState,
} from "@/actions/admin/insurance/updateInsuranceClaimStatusAction";

import type { InsuranceClaimDetailsDTO } from "@/lib/types/insurance/insurance-claim-details.dto";

type InsuranceClaimReviewControlProps = {
  claim: InsuranceClaimDetailsDTO;
};

type ReviewStatus =
  | "UNDER_REVIEW"
  | "ADDITIONAL_INFORMATION_REQUIRED"
  | "APPROVED"
  | "REJECTED";

const initialState: UpdateInsuranceClaimStatusActionState = {
  status: "idle",
  message: "",
};

const STATUS_OPTIONS: {
  value: ReviewStatus;
  label: string;
}[] = [
  { value: "UNDER_REVIEW", label: "Move to under review" },
  {
    value: "ADDITIONAL_INFORMATION_REQUIRED",
    label: "Request additional information",
  },
  { value: "APPROVED", label: "Approve claim" },
  { value: "REJECTED", label: "Reject claim" },
];

export function InsuranceClaimReviewControl({
  claim,
}: InsuranceClaimReviewControlProps) {
  const router = useRouter();

  const [selectedStatus, setSelectedStatus] = useState<ReviewStatus>(
    claim.status === "SUBMITTED" ? "UNDER_REVIEW" : "APPROVED",
  );

  const [approvedAmount, setApprovedAmount] = useState(
    claim.requestedAmount?.toString() ?? "",
  );

  const [decisionReason, setDecisionReason] = useState("");

  const [state, formAction, isPending] = useActionState(
    updateInsuranceClaimStatusAction,
    initialState,
  );

  const availableStatuses = useMemo<ReviewStatus[]>(() => {
    switch (claim.status) {
      case "SUBMITTED":
        return [
          "UNDER_REVIEW",
          "ADDITIONAL_INFORMATION_REQUIRED",
          "APPROVED",
          "REJECTED",
        ];

      case "UNDER_REVIEW":
        return ["ADDITIONAL_INFORMATION_REQUIRED", "APPROVED", "REJECTED"];

      case "ADDITIONAL_INFORMATION_REQUIRED":
        return ["UNDER_REVIEW", "APPROVED", "REJECTED"];

      default:
        return [];
    }
  }, [claim.status]);

  useEffect(() => {
    if (state.status === "success") {
      router.refresh();
    }
  }, [state.status, router]);

  useEffect(() => {
    if (!availableStatuses.includes(selectedStatus)) {
      setSelectedStatus(availableStatuses[0] ?? "UNDER_REVIEW");
    }
  }, [availableStatuses, selectedStatus]);

  if (availableStatuses.length === 0) {
    return null;
  }

  const requiresReason = selectedStatus !== "UNDER_REVIEW";

  const isApproval = selectedStatus === "APPROVED";

  const currency = claim.currency;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
          <ClipboardCheck className="h-5 w-5" />
        </div>

        <div>
          <h2 className="font-semibold text-slate-900 dark:text-white">
            Claim review
          </h2>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Review the claim and record an administrative decision.
          </p>
        </div>
      </div>

      <form action={formAction} className="mt-5 space-y-4">
        <input type="hidden" name="claimId" value={claim.id} />

        <div className="space-y-2">
          <label
            htmlFor={`claim-status-${claim.id}`}
            className="text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Review action
          </label>

          <select
            id={`claim-status-${claim.id}`}
            name="status"
            value={selectedStatus}
            onChange={(event) =>
              setSelectedStatus(event.target.value as ReviewStatus)
            }
            disabled={isPending}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/10 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {STATUS_OPTIONS.filter((option) =>
              availableStatuses.includes(option.value),
            ).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {isApproval && (
          <div className="space-y-2">
            <label
              htmlFor={`approved-amount-${claim.id}`}
              className="text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Approved amount ({currency})
            </label>

            <input
              id={`approved-amount-${claim.id}`}
              type="number"
              name="approvedAmount"
              min="0.01"
              max={
                claim.requestedAmount !== null
                  ? Math.min(claim.requestedAmount, claim.policy.coverageAmount)
                  : claim.policy.coverageAmount
              }
              step="0.01"
              value={approvedAmount}
              onChange={(event) => setApprovedAmount(event.target.value)}
              required
              disabled={isPending}
              placeholder="Enter approved amount"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/10 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Requested:{" "}
              {claim.requestedAmount?.toLocaleString() ?? "Not specified"}{" "}
              {currency}
              {" · "}
              Policy coverage: {claim.policy.coverageAmount.toLocaleString()}{" "}
              {currency}
            </p>
          </div>
        )}

        {requiresReason && (
          <div className="space-y-2">
            <label
              htmlFor={`decision-reason-${claim.id}`}
              className="text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Decision reason
            </label>

            <textarea
              id={`decision-reason-${claim.id}`}
              name="decisionReason"
              value={decisionReason}
              onChange={(event) => setDecisionReason(event.target.value)}
              required
              disabled={isPending}
              rows={4}
              placeholder={
                selectedStatus === "ADDITIONAL_INFORMATION_REQUIRED"
                  ? "Explain what additional information is required..."
                  : selectedStatus === "REJECTED"
                    ? "Explain why this claim is being rejected..."
                    : "Provide the reason for approving this claim..."
              }
              className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/10 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        )}

        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />

          <p>
            {isApproval
              ? "Approval records the amount authorized for this claim. It does not initiate payment or mark the claim as settled."
              : selectedStatus === "REJECTED"
                ? "Rejecting a claim is a final decision. Ensure the reason is accurate before proceeding."
                : selectedStatus === "ADDITIONAL_INFORMATION_REQUIRED"
                  ? "The claim will remain unresolved while the claimant provides the requested information."
                  : "Moving a claim into review records that an administrator has started assessing it."}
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
            disabled={isPending}
            className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
              selectedStatus === "APPROVED"
                ? "bg-emerald-600 hover:bg-emerald-700"
                : selectedStatus === "REJECTED"
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-sky-600 hover:bg-sky-700"
            }`}
          >
            {isPending ? (
              <>
                <LoaderCircle className="h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              "Submit decision"
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
