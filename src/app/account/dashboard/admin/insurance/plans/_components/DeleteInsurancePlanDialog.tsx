"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Archive,
  Loader2,
  Trash2,
  ShieldCheck,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { deleteInsurancePlanAction } from "@/actions/admin/insurance/plan/deleteInsurancePlanAction";

type DeleteInsurancePlanDialogProps = {
  planId: string;
  planName: string;
  planStatus: string;
  policyCount: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function DeleteInsurancePlanDialog({
  planId,
  planName,
  planStatus,
  policyCount,
  open,
  onOpenChange,
}: DeleteInsurancePlanDialogProps) {
  const router = useRouter();

  const [isProcessing, setIsProcessing] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const isActive = planStatus === "ACTIVE";
  const hasPolicies = policyCount > 0;
  const canDelete = !isActive && !hasPolicies;

  const actionLabel = isActive
    ? "Deactivate plan"
    : canDelete
      ? "Delete permanently"
      : "Unable to delete";

  async function handleAction() {
    setIsProcessing(true);
    setFeedback(null);

    try {
      const result = await deleteInsurancePlanAction(planId);

      if (!result.ok) {
        setFeedback({
          type: "error",
          message: result.message,
        });

        return;
      }

      setFeedback({
        type: "success",
        message: result.message,
      });

      router.refresh();

      if (result.lifecycle === "deleted") {
        onOpenChange(false);
      }
    } catch {
      setFeedback({
        type: "error",
        message: "Something went wrong while processing this plan.",
      });
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!isProcessing) {
          setFeedback(null);
          onOpenChange(value);
        }
      }}
    >
      <DialogContent className="w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-2xl p-0 py-6 sm:w-full">
        <div className="p-5 sm:p-6">
          <DialogHeader className="space-y-3 text-left">
            <div
              className={`flex size-12 items-center justify-center rounded-2xl ${
                isActive
                  ? "bg-amber-100 text-amber-700"
                  : canDelete
                    ? "bg-destructive/10 text-destructive"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              {isActive ? (
                <Archive className="size-5" />
              ) : canDelete ? (
                <Trash2 className="size-5" />
              ) : (
                <ShieldCheck className="size-5" />
              )}
            </div>

            <DialogTitle className="text-lg font-semibold tracking-tight">
              {isActive
                ? "Deactivate insurance plan?"
                : canDelete
                  ? "Delete insurance plan?"
                  : "Plan cannot be deleted"}
            </DialogTitle>

            <DialogDescription className="text-sm leading-6">
              Manage the lifecycle of this insurance plan.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-5 rounded-xl border bg-muted/40 p-4">
            <p className="text-sm font-medium text-foreground">{planName}</p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full border bg-background px-2.5 py-1 text-xs font-medium">
                {planStatus.replace(/_/g, " ")}
              </span>

              <span className="rounded-full border bg-background px-2.5 py-1 text-xs text-muted-foreground">
                {policyCount} {policyCount === 1 ? "policy" : "policies"}
              </span>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {isActive ? (
              <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />

                <div className="space-y-1">
                  <p className="text-sm font-medium">
                    This action will deactivate the plan
                  </p>

                  <p className="text-xs leading-5 opacity-90">
                    The plan will no longer be available for new purchases.
                    Existing policies and associated records will remain intact.
                  </p>
                </div>
              </div>
            ) : canDelete ? (
              <div className="flex gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-3.5 text-destructive">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />

                <div className="space-y-1">
                  <p className="text-sm font-medium">Permanent deletion</p>

                  <p className="text-xs leading-5">
                    This plan has no associated policies. It will be permanently
                    removed and cannot be recovered.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex gap-3 rounded-xl border bg-muted/50 p-3.5">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" />

                <div className="space-y-1">
                  <p className="text-sm font-medium">
                    Records must be preserved
                  </p>

                  <p className="text-xs leading-5 text-muted-foreground">
                    This plan has existing policies. Permanent deletion is
                    disabled to protect historical and customer records.
                  </p>
                </div>
              </div>
            )}
          </div>

          {feedback && (
            <div
              className={`mt-4 rounded-xl border p-3 text-sm leading-5 ${
                feedback.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
                  : "border-destructive/20 bg-destructive/5 text-destructive"
              }`}
            >
              {feedback.message}
            </div>
          )}
        </div>

        <DialogFooter className="flex flex-col-reverse gap-2 border-t bg-muted/30 px-4 p-4 sm:flex-row sm:justify-end">
          <Button
            variant="outline"
            className="w-full sm:w-auto"
            disabled={isProcessing}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>

          {isActive || canDelete ? (
            <Button
              variant={isActive ? "default" : "destructive"}
              className="w-full sm:w-auto"
              disabled={isProcessing}
              onClick={handleAction}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Processing...
                </>
              ) : (
                actionLabel
              )}
            </Button>
          ) : (
            <Button variant="outline" className="w-full sm:w-auto" disabled>
              Deletion unavailable
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
