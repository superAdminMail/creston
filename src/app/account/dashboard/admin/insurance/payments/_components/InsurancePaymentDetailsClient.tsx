"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  ExternalLink,
  FileText,
  ShieldCheck,
  UserRound,
  Wallet,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { InsurancePaymentDetailDTO } from "@/lib/types/insurance/insurance-payment-detail.dto";
import { AdminOperationsShell } from "../../../_components/AdminOperationsShell";
import { reviewInsurancePayment } from "@/actions/admin/insurance/payments/reviewInsurancePayment";

type Props = {
  payment: InsurancePaymentDetailDTO;
};

const PAYMENT_LIST_URL = "/account/dashboard/admin/insurance/payments";

const POLICY_LIST_URL = "/account/dashboard/admin/insurance/policies";

const PAYMENT_STATUS_LABELS: Record<
  InsurancePaymentDetailDTO["status"],
  string
> = {
  INITIATED: "Initiated",
  PENDING_REVIEW: "Pending review",
  PROCESSING: "Processing",
  SUCCEEDED: "Succeeded",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
  PARTIALLY_REFUNDED: "Partially refunded",
};

const PAYMENT_STATUS_STYLES: Record<
  InsurancePaymentDetailDTO["status"],
  string
> = {
  INITIATED:
    "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
  PENDING_REVIEW:
    "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400",
  PROCESSING:
    "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-500/20 dark:bg-sky-500/10 dark:text-sky-400",
  SUCCEEDED:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400",
  FAILED:
    "border-red-200 bg-red-50 text-red-800 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400",
  CANCELLED:
    "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400",
  REFUNDED:
    "border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-500/20 dark:bg-violet-500/10 dark:text-violet-400",
  PARTIALLY_REFUNDED:
    "border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-500/20 dark:bg-orange-500/10 dark:text-orange-400",
};

const POLICY_STATUS_STYLES: Record<string, string> = {
  PENDING_PAYMENT:
    "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  PAYMENT_PROCESSING:
    "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400",
  PENDING_ISSUANCE:
    "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400",
  ACTIVE:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  DECLINED: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  EXPIRED: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
  CANCELLED:
    "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
  PAYMENT_FAILED: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
};

function formatLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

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

function formatDate(value: string | null) {
  if (!value) return "Not recorded";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not recorded";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function PaymentStatusBadge({
  status,
}: {
  status: InsurancePaymentDetailDTO["status"];
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-semibold ${PAYMENT_STATUS_STYLES[status]}`}
    >
      {PAYMENT_STATUS_LABELS[status]}
    </span>
  );
}

function PolicyStatusBadge({ status }: { status: string }) {
  const styles =
    POLICY_STATUS_STYLES[status] ??
    "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles}`}
    >
      {formatLabel(status)}
    </span>
  );
}

function DetailItem({
  label,
  value,
  breakAll = false,
}: {
  label: string;
  value: string | null | undefined;
  breakAll?: boolean;
}) {
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </p>

      <p
        className={`text-sm font-semibold text-slate-900 dark:text-slate-100 ${
          breakAll ? "break-all" : "break-words"
        }`}
      >
        {value || "Not provided"}
      </p>
    </div>
  );
}

function SectionHeading({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof CreditCard;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        <Icon className="h-5 w-5" />
      </div>

      <div className="min-w-0">
        <h2 className="font-semibold text-slate-900 dark:text-white">
          {title}
        </h2>

        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>
    </div>
  );
}

function TimelineItem({
  title,
  date,
  description,
  icon: Icon,
  tone = "slate",
  isLast = false,
}: {
  title: string;
  date: string | null;
  description: string;
  icon: typeof Clock3;
  tone?: "slate" | "emerald" | "red" | "violet";
  isLast?: boolean;
}) {
  const toneStyles = {
    slate: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    emerald:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
    red: "bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400",
    violet:
      "bg-violet-100 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400",
  };

  return (
    <div className="relative flex gap-3">
      <div className="relative flex flex-col items-center">
        <div
          className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${toneStyles[tone]}`}
        >
          <Icon className="h-4 w-4" />
        </div>

        {!isLast && (
          <div className="absolute top-9 h-full w-px bg-slate-200 dark:bg-slate-800" />
        )}
      </div>

      <div className="min-w-0 flex-1 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {title}
          </p>

          <span className="text-xs text-slate-500 dark:text-slate-400">
            {formatDate(date)}
          </span>
        </div>

        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>
    </div>
  );
}

function PaymentTimeline({ payment }: Props) {
  const events = [
    {
      key: "created",
      title: "Payment initiated",
      date: payment.createdAt,
      description: "The payment record was created.",
      icon: Clock3,
      tone: "slate" as const,
    },
    ...(payment.paidAt
      ? [
          {
            key: "paid",
            title: "Payment successful",
            date: payment.paidAt,
            description: "A successful payment timestamp was recorded.",
            icon: CheckCircle2,
            tone: "emerald" as const,
          },
        ]
      : []),
    ...(payment.failedAt
      ? [
          {
            key: "failed",
            title: "Payment failed",
            date: payment.failedAt,
            description:
              payment.failureReason || "A payment failure was recorded.",
            icon: XCircle,
            tone: "red" as const,
          },
        ]
      : []),
    ...(payment.refundedAt
      ? [
          {
            key: "refunded",
            title: "Payment refunded",
            date: payment.refundedAt,
            description: "A refund timestamp was recorded.",
            icon: Wallet,
            tone: "violet" as const,
          },
        ]
      : []),
  ].sort((a, b) => {
    return new Date(a.date).getTime() - new Date(b.date).getTime();
  });

  return (
    <div className="mt-6">
      {events.map((event, index) => (
        <TimelineItem
          key={event.key}
          title={event.title}
          date={event.date}
          description={event.description}
          icon={event.icon}
          tone={event.tone}
          isLast={index === events.length - 1}
        />
      ))}
    </div>
  );
}

export default function InsurancePaymentDetailsClient({ payment }: Props) {
  const router = useRouter();
  const policy = payment.policy;

  const [reviewNote, setReviewNote] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectionError, setRejectionError] = useState("");
  const [pending, startTransition] = useTransition();

  const canReview =
    payment.status === "PENDING_REVIEW" &&
    ["PENDING_PAYMENT", "PAYMENT_PROCESSING"].includes(policy.status);

  function handleReview(decision: "CONFIRM" | "REJECT") {
    if (!canReview || pending) return;

    if (decision === "REJECT" && !rejectionReason.trim()) {
      setRejectionError("A rejection reason is required.");
      toast.error("Please provide a rejection reason.");
      return;
    }

    setRejectionError("");

    const confirmed = window.confirm(
      decision === "CONFIRM"
        ? "Confirm that this insurance premium payment has been received?"
        : "Reject this insurance premium payment?",
    );

    if (!confirmed) return;

    startTransition(async () => {
      const result = await reviewInsurancePayment({
        paymentId: payment.id,
        decision,
        note:
          decision === "REJECT"
            ? rejectionReason.trim()
            : reviewNote.trim() || undefined,
      });

      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      router.refresh();
    });
  }

  return (
    <AdminOperationsShell
      title="Payment details"
      description="Review the insurance premium transaction and its associated policy."
    >
      <div className="space-y-6">
        <div>
          <Link
            href={PAYMENT_LIST_URL}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to payments
          </Link>
        </div>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
          <div className="border-b border-slate-200 p-5 dark:border-slate-800 sm:p-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400">
                    <CreditCard className="h-5 w-5" />
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Payment reference
                    </p>

                    <h2 className="mt-1 break-all text-lg font-bold text-slate-900 dark:text-white">
                      {payment.reference}
                    </h2>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <PaymentStatusBadge status={payment.status} />

                  <span className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
                    Insurance premium
                  </span>
                </div>
              </div>

              <div className="lg:text-right">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Payment amount
                </p>

                <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {formatMoney(payment.amount, payment.currency)}
                </p>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Created {formatDate(payment.createdAt)}
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
            <DetailItem
              label="Payment provider"
              value={payment.paymentProvider}
            />

            <DetailItem
              label="Provider reference"
              value={payment.providerReference}
              breakAll
            />

            <DetailItem label="Payment ID" value={payment.id} breakAll />

            <DetailItem
              label="Last updated"
              value={formatDate(payment.updatedAt)}
            />
          </div>
        </section>

        <div className="grid gap-6 xl:grid-cols-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-6 xl:col-span-3">
            <SectionHeading
              icon={FileText}
              title="Transaction information"
              description="Recorded details and outcome of this payment."
            />

            <div className="mt-6 grid gap-x-6 gap-y-6 sm:grid-cols-2">
              <DetailItem
                label="Payment reference"
                value={payment.reference}
                breakAll
              />

              <DetailItem
                label="Payment status"
                value={PAYMENT_STATUS_LABELS[payment.status]}
              />

              <DetailItem
                label="Amount"
                value={formatMoney(payment.amount, payment.currency)}
              />

              <DetailItem label="Currency" value={payment.currency} />

              <DetailItem label="Provider" value={payment.paymentProvider} />

              <DetailItem
                label="Provider transaction reference"
                value={payment.providerReference}
                breakAll
              />

              <DetailItem
                label="Created at"
                value={formatDate(payment.createdAt)}
              />

              <DetailItem
                label="Last updated"
                value={formatDate(payment.updatedAt)}
              />
            </div>

            {payment.failureReason && (
              <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-500/20 dark:bg-red-500/5">
                <div className="flex items-start gap-3">
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />

                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-red-800 dark:text-red-300">
                      Payment failure reason
                    </p>

                    <p className="mt-1 break-words text-sm text-red-700 dark:text-red-300/80">
                      {payment.failureReason}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-6 xl:col-span-2">
            <SectionHeading
              icon={CalendarDays}
              title="Payment timeline"
              description="Recorded payment events."
            />

            <PaymentTimeline payment={payment} />
          </section>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-6">
          <SectionHeading
            icon={UserRound}
            title="Customer information"
            description="Customer associated with this insurance payment."
          />

          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <DetailItem label="Customer name" value={policy.customer.name} />

            <DetailItem label="Email address" value={policy.customer.email} />

            <DetailItem label="Insurance plan" value={policy.plan.name} />
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-col gap-4 border-b border-slate-200 p-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <SectionHeading
              icon={ShieldCheck}
              title="Associated insurance policy"
              description="Policy linked to this payment transaction."
            />

            <Link
              href={`${POLICY_LIST_URL}/${policy.id}`}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              View policy
              <ExternalLink className="h-4 w-4" />
            </Link>
          </div>

          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {policy.policyNumber}
              </h3>

              <PolicyStatusBadge status={policy.status} />
            </div>

            <div className="mt-6 grid gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
              <DetailItem label="Insurance plan" value={policy.plan.name} />

              <DetailItem
                label="Policy premium"
                value={formatMoney(policy.premiumAmount, policy.currency)}
              />

              <DetailItem
                label="Coverage amount"
                value={formatMoney(policy.coverageAmount, policy.currency)}
              />

              <DetailItem
                label="Policy purchased"
                value={formatDate(policy.purchasedAt)}
              />

              <DetailItem
                label="Policy issued"
                value={formatDate(policy.issuedAt)}
              />

              <DetailItem
                label="Coverage starts"
                value={formatDate(policy.coverageStartsAt)}
              />

              <DetailItem
                label="Coverage ends"
                value={formatDate(policy.coverageEndsAt)}
              />

              <DetailItem label="Policy ID" value={policy.id} breakAll />
            </div>

            {(policy.investmentOrderId || policy.savingsAccountId) && (
              <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
                <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Linked financial account
                </p>

                <div className="grid gap-5 sm:grid-cols-2">
                  {policy.investmentOrderId && (
                    <DetailItem
                      label="Investment order ID"
                      value={policy.investmentOrderId}
                      breakAll
                    />
                  )}

                  {policy.savingsAccountId && (
                    <DetailItem
                      label="Savings account ID"
                      value={policy.savingsAccountId}
                      breakAll
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {canReview && (
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
            <div className="border-b border-slate-200 p-5 dark:border-slate-800 sm:p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                  <CheckCircle2 className="h-5 w-5" />
                </div>

                <div>
                  <h2 className="font-semibold text-slate-900 dark:text-white">
                    Payment review
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Verify that the insurance premium has been received before
                    confirming this payment.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/20 dark:bg-amber-500/5">
                <div className="flex items-start gap-3">
                  <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />

                  <div>
                    <p className="text-sm font-semibold text-amber-900 dark:text-amber-300">
                      Awaiting payment review
                    </p>
                    <p className="mt-1 text-sm leading-6 text-amber-800 dark:text-amber-400/90">
                      Confirming this payment will mark it as successful and
                      move the associated insurance policy to pending issuance.
                      Rejecting it will mark the policy payment as failed.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="insurance-review-note"
                  className="text-sm font-semibold text-slate-800 dark:text-slate-200"
                >
                  Review note{" "}
                  <span className="font-normal text-slate-400">(Optional)</span>
                </label>

                <Textarea
                  id="insurance-review-note"
                  value={reviewNote}
                  onChange={(event) => setReviewNote(event.target.value)}
                  disabled={pending}
                  rows={3}
                  placeholder="Add an optional review note..."
                  className="resize-y rounded-xl border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="insurance-rejection-reason"
                  className="text-sm font-semibold text-slate-800 dark:text-slate-200"
                >
                  Rejection reason
                </label>

                <Textarea
                  id="insurance-rejection-reason"
                  value={rejectionReason}
                  onChange={(event) => {
                    setRejectionReason(event.target.value);
                    if (rejectionError) setRejectionError("");
                  }}
                  disabled={pending}
                  rows={3}
                  aria-invalid={Boolean(rejectionError)}
                  placeholder="Provide a reason if you intend to reject this payment..."
                  className="resize-y rounded-xl border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />

                {rejectionError && (
                  <p className="text-xs font-medium text-red-600 dark:text-red-400">
                    {rejectionError}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                  Payment amount:{" "}
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {formatMoney(payment.amount, payment.currency)}
                  </span>
                </p>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={pending}
                    onClick={() => handleReview("REJECT")}
                    className="h-11 rounded-xl border-red-200 bg-white px-5 text-red-700 hover:bg-red-50 hover:text-red-800 dark:border-red-500/20 dark:bg-transparent dark:text-red-400 dark:hover:bg-red-500/10"
                  >
                    <XCircle className="mr-2 h-4 w-4" />
                    {pending ? "Processing..." : "Reject payment"}
                  </Button>

                  <Button
                    type="button"
                    disabled={pending}
                    onClick={() => handleReview("CONFIRM")}
                    className="h-11 rounded-xl bg-emerald-600 px-5 font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    {pending ? "Processing..." : "Approve payment"}
                  </Button>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </AdminOperationsShell>
  );
}
