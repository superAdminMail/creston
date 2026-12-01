"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { reviewInsurancePayment } from "@/actions/admin/insurance/payments/reviewInsurancePayment";

type InsurancePaymentReviewActionProps = {
  paymentId: string;
  paymentReference: string;
};

type ReviewDecision = "CONFIRM" | "REJECT";

export default function InsurancePaymentReviewAction({
  paymentId,
  paymentReference,
}: InsurancePaymentReviewActionProps) {
  const router = useRouter();

  const [reviewNote, setReviewNote] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [decision, setDecision] = useState<ReviewDecision | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleReview = (selectedDecision: ReviewDecision) => {
    if (isPending) return;

    if (selectedDecision === "REJECT" && !rejectionReason.trim()) {
      toast.error("Rejection reason is required.");
      return;
    }

    setDecision(selectedDecision);
  };

  const submitReview = () => {
    if (!decision || isPending) return;

    if (decision === "REJECT" && !rejectionReason.trim()) {
      toast.error("Please provide a reason for rejecting this payment.");
      setDecision(null);
      return;
    }

    startTransition(async () => {
      const result = await reviewInsurancePayment({
        paymentId,
        decision,
        note:
          decision === "REJECT"
            ? rejectionReason.trim()
            : reviewNote.trim() || undefined,
      });

      if (!result.ok) {
        toast.error(result.message || "Unable to review this payment.");
        setDecision(null);
        return;
      }

      toast.success(
        decision === "CONFIRM"
          ? "Payment confirmed successfully."
          : "Payment rejected successfully.",
      );

      setDecision(null);
      router.refresh();
    });
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="insurance-review-note">
          Review note
          <span className="ml-1 font-normal text-muted-foreground">
            (Optional)
          </span>
        </Label>

        <Textarea
          id="insurance-review-note"
          value={reviewNote}
          onChange={(event) => setReviewNote(event.target.value)}
          placeholder="Add an internal note about this payment review..."
          rows={3}
          disabled={isPending}
          className="resize-y"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="insurance-rejection-reason">
          Rejection reason
          <span className="ml-1 text-destructive">*</span>
        </Label>

        <Textarea
          id="insurance-rejection-reason"
          value={rejectionReason}
          onChange={(event) => setRejectionReason(event.target.value)}
          placeholder="Required only when rejecting this payment..."
          rows={3}
          disabled={isPending}
          className="resize-y"
        />

        <p className="text-xs text-muted-foreground">
          A clear reason is required if the submitted payment cannot be
          verified.
        </p>
      </div>

      <div className="grid gap-2">
        <Button
          type="button"
          onClick={() => handleReview("CONFIRM")}
          disabled={isPending}
          className="w-full gap-2"
        >
          <ShieldCheck className="size-4" />
          Confirm payment
        </Button>

        <Button
          type="button"
          variant="destructive"
          onClick={() => handleReview("REJECT")}
          disabled={isPending}
          className="w-full gap-2"
        >
          <XCircle className="size-4" />
          Reject payment
        </Button>
      </div>

      {decision && (
        <div className="space-y-4 rounded-xl border bg-muted/40 p-4">
          <div className="flex items-start gap-3">
            {decision === "CONFIRM" ? (
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
            )}

            <div className="min-w-0">
              <p className="text-sm font-semibold">
                {decision === "CONFIRM"
                  ? "Confirm this payment?"
                  : "Reject this payment?"}
              </p>

              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {decision === "CONFIRM"
                  ? `You are confirming that payment ${paymentReference} has been received. The policy will move to pending issuance.`
                  : `You are rejecting payment ${paymentReference}. The policy will be marked as payment failed.`}
              </p>
            </div>
          </div>

          {decision === "REJECT" && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-3">
              <p className="text-xs font-semibold text-destructive">
                Rejection reason
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm">
                {rejectionReason.trim() || "No reason provided"}
              </p>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => setDecision(null)}
            >
              Go back
            </Button>

            <Button
              type="button"
              size="sm"
              variant={decision === "REJECT" ? "destructive" : "default"}
              disabled={
                isPending || (decision === "REJECT" && !rejectionReason.trim())
              }
              onClick={submitReview}
              className="gap-2"
            >
              {isPending && <Loader2 className="size-4 animate-spin" />}
              {isPending
                ? "Processing..."
                : decision === "CONFIRM"
                  ? "Confirm decision"
                  : "Confirm rejection"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
