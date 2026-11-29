"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { InsurancePolicyStatus } from "@/generated/prisma";
import { issueInsurancePolicy } from "@/actions/admin/insurance/issueInsurancePolicy";

type InsurancePolicyIssuanceControlProps = {
  policyId: string;
  status: InsurancePolicyStatus;
};

export function InsurancePolicyIssuanceControl({
  policyId,
  status,
}: InsurancePolicyIssuanceControlProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showConfirmation, setShowConfirmation] = useState(false);

  const canIssue = status === InsurancePolicyStatus.PENDING_ISSUANCE;

  const confirmIssuance = () => {
    if (!canIssue || isPending) return;

    startTransition(async () => {
      try {
        const result = await issueInsurancePolicy({
          policyId,
        });

        if (!result.ok) {
          toast.error(result.message);
          return;
        }

        toast.success(result.message);
        setShowConfirmation(false);
        router.refresh();
      } catch {
        toast.error("Unable to issue the insurance policy. Please try again.");
      }
    });
  };

  if (!canIssue) return null;

  return (
    <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm dark:border-emerald-900/60 dark:bg-slate-950">
      <div className="flex items-start gap-3 border-b border-emerald-100 p-5 dark:border-emerald-900/50">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
          <ShieldCheck className="size-5" />
        </div>

        <div>
          <h2 className="font-semibold text-slate-900 dark:text-white">
            Insurance issuance
          </h2>

          <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
            This purchase has completed payment and is awaiting issuance
            approval. Approving issuance activates the insurance coverage.
          </p>
        </div>
      </div>

      <div className="space-y-5 p-5">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-500/5">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />

            <p className="text-sm leading-6 text-amber-800 dark:text-amber-300">
              Confirm that the purchase and its completed payment have been
              reviewed before approving issuance. This action activates the
              policy.
            </p>
          </div>
        </div>

        {showConfirmation ? (
          <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900/60 dark:bg-emerald-500/5">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Confirm insurance issuance
              </h3>

              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Are you sure you want to approve issuance? The purchase will
                move from Pending Issuance to Active.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowConfirmation(false)}
                disabled={isPending}
              >
                Go back
              </Button>

              <Button
                type="button"
                onClick={confirmIssuance}
                disabled={isPending}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Approving issuance...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="mr-2 size-4" />
                    Approve and activate
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() => setShowConfirmation(true)}
              disabled={isPending}
              className="w-full bg-emerald-600 text-white hover:bg-emerald-700 sm:w-auto"
            >
              <ShieldCheck className="mr-2 size-4" />
              Review issuance
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
