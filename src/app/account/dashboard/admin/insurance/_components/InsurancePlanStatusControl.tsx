"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";

import {
  updateInsurancePlanStatusAction,
  type UpdateInsurancePlanStatusActionState,
} from "@/actions/admin/insurance/plan/updateInsurancePlanStatusAction";
import { InsurancePlanStatusDTO } from "@/lib/types/insurance/insurance-plan.dto";

type InsurancePlanStatusControlProps = {
  planId: string;
  currentStatus: InsurancePlanStatusDTO;
};

const initialState: UpdateInsurancePlanStatusActionState = {
  status: "idle",
  message: "",
};

const statusOptions = [
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "ARCHIVED", label: "Archived" },
] as const;

export default function InsurancePlanStatusControl({
  planId,
  currentStatus,
}: InsurancePlanStatusControlProps) {
  const router = useRouter();

  const [state, formAction, isPending] = useActionState(
    updateInsurancePlanStatusAction,
    initialState,
  );

  useEffect(() => {
    if (state.status === "success") {
      router.refresh();
    }
  }, [state.status, router]);

  const availableStatuses = statusOptions.filter(
    (option) => option.value !== currentStatus,
  );

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400">
          <ShieldCheck className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-slate-900 dark:text-white">
            Plan status
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Control whether this insurance plan is available for new purchases.
            Existing policies are not automatically cancelled when a plan is
            deactivated.
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="text-sm text-slate-500 dark:text-slate-400">
          Current status:
        </span>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          {currentStatus.charAt(0) + currentStatus.slice(1).toLowerCase()}
        </span>
      </div>

      {currentStatus === "ARCHIVED" ? (
        <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
          This plan is archived. It should remain unavailable for new purchases.
        </p>
      ) : (
        <form action={formAction} className="mt-5 space-y-4">
          <input type="hidden" name="planId" value={planId} />

          <div>
            <label
              htmlFor="insurance-plan-status"
              className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Change status to
            </label>

            <select
              id="insurance-plan-status"
              name="status"
              defaultValue=""
              required
              disabled={isPending}
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="" disabled>
                Select a status
              </option>

              {availableStatuses.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isPending ? "Updating status..." : "Update status"}
          </button>
        </form>
      )}

      {state.message && (
        <div
          role="status"
          className={`mt-4 rounded-lg p-3 text-sm ${
            state.status === "success"
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
              : "bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400"
          }`}
        >
          {state.message}
        </div>
      )}
    </div>
  );
}
