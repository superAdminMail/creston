"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "sonner";

import { cancelInsurancePolicy } from "@/actions/user/insurance/cancelInsurancePolicy";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type CancelInsurancePolicyButtonProps = {
  policyId: string;
  policyNumber: string;
  status: string;
};

const cancellableStatuses = ["PENDING_PAYMENT", "PAYMENT_FAILED", "DECLINED"];

export function CancelInsurancePolicyButton({
  policyId,
  policyNumber,
  status,
}: CancelInsurancePolicyButtonProps) {
  const router = useRouter();

  const [isPending, startTransition] = useTransition();
  const [isVisible, setIsVisible] = useState(
    cancellableStatuses.includes(status),
  );
  const [isOpen, setIsOpen] = useState(false);

  if (!isVisible) return null;

  function handleCancel() {
    startTransition(async () => {
      const result = await cancelInsurancePolicy(policyId);

      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      toast.custom(
        (id) => (
          <div className="flex w-full max-w-md items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-white/10 dark:bg-slate-950">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-950 dark:text-white">
                Policy cancelled successfully
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">
                Your insurance policy has been cancelled. You can purchase a new
                policy for this product whenever you're ready.
              </p>
            </div>

            <button
              type="button"
              onClick={() => toast.dismiss(id)}
              className="text-xs font-medium text-slate-400 transition-colors hover:text-slate-700 dark:hover:text-white"
            >
              Dismiss
            </button>
          </div>
        ),
        {
          duration: 6000,
          position: "top-right",
        },
      );

      setIsOpen(false);
      setIsVisible(false);

      router.refresh();
    });
  }

  return (
    <>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        onClick={() => setIsOpen(true)}
        className="border-rose-200 text-rose-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-900 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
      >
        <XCircle className="mr-2 size-4" />
        Cancel policy
      </Button>

      <Dialog
        open={isOpen}
        onOpenChange={(open) => {
          if (!isPending) setIsOpen(open);
        }}
      >
        <DialogContent className="border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-white sm:max-w-md">
          <DialogHeader className="items-center text-center">
            <div className="mb-2 flex size-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
              <ShieldAlert size={27} />
            </div>

            <DialogTitle className="text-lg font-semibold">
              Cancel insurance policy?
            </DialogTitle>

            <DialogDescription className="max-w-sm text-center text-sm leading-6 text-slate-500 dark:text-slate-400">
              You are about to cancel your insurance application. Please review
              the details before continuing.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Policy number
              </p>

              <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                {policyNumber}
              </p>
            </div>

            <div className="rounded-xl border border-rose-100 bg-rose-50/70 p-3 dark:border-rose-900/40 dark:bg-rose-950/20">
              <p className="text-sm leading-6 text-rose-800 dark:text-rose-300">
                This action will permanently close this insurance application.
                Any payment already submitted or received must be handled
                separately. Cancelling this policy does not automatically
                initiate a refund.
              </p>
            </div>

            <p className="text-center text-xs text-slate-500 dark:text-slate-400">
              This action cannot be undone.
            </p>
          </div>

          <DialogFooter className="gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              disabled={isPending}
              onClick={() => setIsOpen(false)}
              className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              Keep policy
            </Button>

            <Button
              type="button"
              disabled={isPending}
              onClick={handleCancel}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Cancelling...
                </>
              ) : (
                <>
                  <XCircle className="mr-2 size-4" />
                  Confirm cancellation
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
