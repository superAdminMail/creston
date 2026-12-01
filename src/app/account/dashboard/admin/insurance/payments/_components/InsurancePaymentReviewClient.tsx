"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileCheck2,
  FileText,
  ShieldCheck,
  UserRound,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { InsurancePaymentReviewDetail } from "@/lib/types/payments/insurancePaymentReviewDetail.types";
import InsurancePaymentReviewAction from "./InsurancePaymentReviewAction";

type InsurancePaymentReviewClientProps = {
  payment: InsurancePaymentReviewDetail;
};

function formatCurrency(amount: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(value: string | null) {
  if (!value) return "Not available";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function getPaymentStatus(status: string) {
  const styles: Record<string, string> = {
    PENDING_REVIEW: "border-amber-200 bg-amber-50 text-amber-700",
    SUCCEEDED: "border-emerald-200 bg-emerald-50 text-emerald-700",
    FAILED: "border-red-200 bg-red-50 text-red-700",
    INITIATED: "border-slate-200 bg-slate-50 text-slate-700",
    PROCESSING: "border-blue-200 bg-blue-50 text-blue-700",
    CANCELLED: "border-slate-200 bg-slate-50 text-slate-600",
    REFUNDED: "border-purple-200 bg-purple-50 text-purple-700",
    PARTIALLY_REFUNDED: "border-purple-200 bg-purple-50 text-purple-700",
  };

  return styles[status] ?? "border-slate-200 bg-slate-50 text-slate-700";
}

function getPolicyStatus(status: string) {
  const styles: Record<string, string> = {
    PENDING_PAYMENT: "border-amber-200 bg-amber-50 text-amber-700",
    PAYMENT_PROCESSING: "border-blue-200 bg-blue-50 text-blue-700",
    PENDING_ISSUANCE: "border-emerald-200 bg-emerald-50 text-emerald-700",
    ACTIVE: "border-emerald-200 bg-emerald-50 text-emerald-700",
    PAYMENT_FAILED: "border-red-200 bg-red-50 text-red-700",
    DECLINED: "border-red-200 bg-red-50 text-red-700",
    EXPIRED: "border-slate-200 bg-slate-50 text-slate-600",
    CANCELLED: "border-slate-200 bg-slate-50 text-slate-600",
  };

  return styles[status] ?? "border-slate-200 bg-slate-50 text-slate-700";
}

function formatStatus(status: string) {
  return status
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function DetailItem({
  label,
  value,
  valueClassName,
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p
        className={cn(
          "break-words text-sm font-medium text-foreground",
          valueClassName,
        )}
      >
        {value}
      </p>
    </div>
  );
}

function SectionHeading({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <Icon className="size-4" />
      </div>

      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
    </div>
  );
}

export default function InsurancePaymentReviewClient({
  payment,
}: InsurancePaymentReviewClientProps) {
  const router = useRouter();
  const [isRefreshing, startRefresh] = useTransition();
  const [receiptExpanded, setReceiptExpanded] = useState(false);

  const canReview = useMemo(
    () =>
      payment.paymentStatus === "PENDING_REVIEW" &&
      ["PENDING_PAYMENT", "PAYMENT_PROCESSING"].includes(payment.policyStatus),
    [payment.paymentStatus, payment.policyStatus],
  );

  const reviewCompleted = !canReview;

  const receiptIsImage =
    payment.receipt?.mimeType?.startsWith("image/") ?? false;

  const receiptIsPdf = payment.receipt?.mimeType === "application/pdf";

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-3">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="-ml-2 w-fit gap-2 text-muted-foreground"
          >
            <Link href="/account/dashboard/admin/insurance/payments">
              <ArrowLeft className="size-4" />
              Back to insurance payments
            </Link>
          </Button>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
                Payment review
              </h1>

              <Badge
                variant="outline"
                className={cn(
                  "rounded-full font-medium",
                  getPaymentStatus(payment.paymentStatus),
                )}
              >
                {formatStatus(payment.paymentStatus)}
              </Badge>
            </div>

            <p className="mt-1 text-sm text-muted-foreground">
              Review the submitted payment evidence and decide whether the
              insurance premium has been received.
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={isRefreshing}
          onClick={() => startRefresh(() => router.refresh())}
          className="w-fit gap-2"
        >
          <Clock3 className="size-4" />
          Refresh details
        </Button>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              Payment amount
            </p>
            <Wallet className="size-4 text-muted-foreground" />
          </div>

          <p className="mt-3 text-2xl font-semibold tracking-tight">
            {formatCurrency(payment.amount, payment.currency)}
          </p>

          <p className="mt-1 truncate text-xs text-muted-foreground">
            Reference: {payment.reference}
          </p>
        </div>

        <div className="rounded-2xl border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">Client</p>
            <UserRound className="size-4 text-muted-foreground" />
          </div>

          <p className="mt-3 truncate text-lg font-semibold">
            {payment.policy.investor.name || "Unnamed client"}
          </p>

          <p className="mt-1 truncate text-xs text-muted-foreground">
            {payment.policy.investor.email}
          </p>
        </div>

        <div className="rounded-2xl border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              Submission date
            </p>
            <CalendarDays className="size-4 text-muted-foreground" />
          </div>

          <p className="mt-3 text-base font-semibold">
            {formatDate(payment.proof.submittedAt || payment.createdAt)}
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            Payment submitted for verification
          </p>
        </div>

        <div className="rounded-2xl border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              Policy status
            </p>
            <ShieldCheck className="size-4 text-muted-foreground" />
          </div>

          <div className="mt-3">
            <Badge
              variant="outline"
              className={cn(
                "rounded-full",
                getPolicyStatus(payment.policyStatus),
              )}
            >
              {formatStatus(payment.policyStatus)}
            </Badge>
          </div>

          <p className="mt-2 truncate text-xs text-muted-foreground">
            {payment.policy.policyNumber}
          </p>
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
            <SectionHeading
              icon={UserRound}
              title="Client information"
              description="Identity and contact details associated with this insurance policy."
            />

            <Separator className="my-5" />

            <div className="grid gap-5 sm:grid-cols-2">
              <DetailItem
                label="Full name"
                value={payment.policy.investor.name || "Not provided"}
              />
              <DetailItem
                label="Email address"
                value={payment.policy.investor.email}
              />
              <DetailItem
                label="Phone number"
                value={payment.policy.investor.phoneNumber || "Not provided"}
              />
              <DetailItem
                label="Investor profile"
                value={payment.policy.investor.id}
              />
            </div>
          </section>

          <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
            <SectionHeading
              icon={FileCheck2}
              title="Payment evidence"
              description="Details submitted by the client to support the payment claim."
            />

            <Separator className="my-5" />

            <div className="grid gap-5 sm:grid-cols-2">
              <DetailItem label="Payment reference" value={payment.reference} />
              <DetailItem
                label="Proof submission method"
                value={
                  payment.proof.proofMode
                    ? formatStatus(payment.proof.proofMode)
                    : "Not provided"
                }
              />
              <DetailItem
                label="Depositor name"
                value={payment.proof.depositorName || "Not provided"}
              />
              <DetailItem
                label="Account name"
                value={payment.proof.depositorAccountName || "Not provided"}
              />
              <DetailItem
                label="Account number"
                value={payment.proof.depositorAccountNo || "Not provided"}
              />
              <DetailItem
                label="Transfer reference"
                value={payment.proof.transferReference || "Not provided"}
              />
              <DetailItem
                label="Claimed amount"
                value={
                  payment.proof.claimedAmount !== null
                    ? formatCurrency(
                        payment.proof.claimedAmount,
                        payment.currency,
                      )
                    : "Not provided"
                }
              />
              <DetailItem
                label="Submitted at"
                value={formatDate(payment.proof.submittedAt)}
              />
            </div>

            {payment.proof.note && (
              <>
                <Separator className="my-5" />

                <div className="space-y-2">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Client note
                  </p>
                  <p className="whitespace-pre-wrap rounded-xl bg-muted/50 p-4 text-sm leading-relaxed">
                    {payment.proof.note}
                  </p>
                </div>
              </>
            )}

            <Separator className="my-5" />

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">Payment receipt</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Uploaded evidence attached to this submission.
                  </p>
                </div>

                {payment.receipt && (
                  <Badge variant="outline" className="rounded-full">
                    {payment.receipt.mimeType || "File"}
                  </Badge>
                )}
              </div>

              {payment.receipt ? (
                <div className="overflow-hidden rounded-xl border bg-muted/20">
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-background">
                        <FileText className="size-5 text-muted-foreground" />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {payment.receipt.originalName ||
                            payment.receipt.fileName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {payment.receipt.sizeBytes
                            ? `${(payment.receipt.sizeBytes / 1024 / 1024).toFixed(2)} MB`
                            : "File size unavailable"}
                        </p>
                      </div>
                    </div>

                    {payment.receipt.url && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setReceiptExpanded((current) => !current)
                        }
                        className="gap-2"
                      >
                        {receiptExpanded ? "Hide preview" : "Preview"}
                        <ArrowUpRight className="size-3.5" />
                      </Button>
                    )}
                  </div>

                  {receiptExpanded && payment.receipt.url && (
                    <div className="border-t bg-background p-3">
                      {receiptIsImage ? (
                        <img
                          src={payment.receipt.url}
                          alt="Submitted payment receipt"
                          className="mx-auto max-h-[520px] w-full rounded-lg object-contain"
                        />
                      ) : receiptIsPdf ? (
                        <iframe
                          src={payment.receipt.url}
                          title="Payment receipt PDF"
                          className="h-[520px] w-full rounded-lg border"
                        />
                      ) : (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                          Preview is not available for this file type.
                        </p>
                      )}
                    </div>
                  )}

                  {!payment.receipt.url && (
                    <div className="border-t px-4 py-3 text-xs text-muted-foreground">
                      This file is stored privately. A secure receipt preview
                      endpoint is required before it can be displayed here.
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-8 text-center">
                  <FileText className="size-7 text-muted-foreground" />
                  <p className="mt-2 text-sm font-medium">
                    No receipt uploaded
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    The client did not attach a receipt to this payment proof.
                  </p>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
            <SectionHeading
              icon={ShieldCheck}
              title="Insurance policy"
              description="The insurance plan and financial product associated with this payment."
            />

            <Separator className="my-5" />

            <div className="grid gap-5 sm:grid-cols-2">
              <DetailItem
                label="Policy number"
                value={payment.policy.policyNumber}
              />
              <DetailItem
                label="Insurance plan"
                value={payment.policy.planName}
              />
              <DetailItem
                label="Premium amount"
                value={formatCurrency(
                  payment.policy.premiumAmount,
                  payment.policy.currency,
                )}
              />
              <DetailItem
                label="Coverage amount"
                value={formatCurrency(
                  payment.policy.coverageAmount,
                  payment.policy.currency,
                )}
              />
              <DetailItem
                label="Insured product"
                value={payment.policy.insuredProduct.name}
              />
              <DetailItem
                label="Product type"
                value={formatStatus(payment.policy.insuredProduct.type)}
              />
              <DetailItem
                label="Purchase date"
                value={formatDate(payment.policy.purchasedAt)}
              />
              <DetailItem
                label="Coverage start"
                value={formatDate(payment.policy.coverageStartsAt)}
              />
              <DetailItem
                label="Coverage end"
                value={formatDate(payment.policy.coverageEndsAt)}
              />
            </div>
          </section>
        </div>

        <aside className="min-w-0 space-y-5 lg:sticky lg:top-6">
          <section className="rounded-2xl border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <FileCheck2 className="size-5" />
              </div>

              <div>
                <h2 className="text-sm font-semibold">Review decision</h2>
                <p className="text-xs text-muted-foreground">
                  Payment verification
                </p>
              </div>
            </div>

            <Separator className="my-5" />

            {canReview ? (
              <InsurancePaymentReviewAction
                paymentId={payment.id}
                paymentReference={payment.reference}
              />
            ) : (
              <div className="space-y-3">
                <div
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-3",
                    payment.paymentStatus === "SUCCEEDED"
                      ? "border-emerald-200 bg-emerald-50"
                      : payment.paymentStatus === "FAILED"
                        ? "border-red-200 bg-red-50"
                        : "border-muted bg-muted/40",
                  )}
                >
                  {payment.paymentStatus === "SUCCEEDED" ? (
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  ) : (
                    <Clock3 className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  )}

                  <div>
                    <p className="text-sm font-semibold">
                      {payment.paymentStatus === "SUCCEEDED"
                        ? "Payment confirmed"
                        : payment.paymentStatus === "FAILED"
                          ? "Payment rejected"
                          : "Review unavailable"}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {payment.paymentStatus === "SUCCEEDED"
                        ? "This payment has been confirmed. The policy is now eligible for the issuance workflow."
                        : payment.paymentStatus === "FAILED"
                          ? "This payment was rejected. The policy payment status has been updated."
                          : "This payment is no longer eligible for review."}
                    </p>
                  </div>
                </div>

                {payment.failureReason && (
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">
                      Recorded reason
                    </p>
                    <p className="rounded-lg bg-muted/50 p-3 text-sm">
                      {payment.failureReason}
                    </p>
                  </div>
                )}

                <p className="text-xs text-muted-foreground">
                  Last updated: {formatDate(payment.updatedAt)}
                </p>
              </div>
            )}
          </section>

          <section className="rounded-2xl border bg-card p-5 shadow-sm">
            <h2 className="text-sm font-semibold">Review guidelines</h2>

            <ul className="mt-4 space-y-3 text-xs leading-relaxed text-muted-foreground">
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                Confirm the transfer reference against the submitted evidence.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                Verify the amount and receiving account details.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                Ensure the payment belongs to the displayed client and policy.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                Reject only when the payment cannot be verified or is invalid.
              </li>
            </ul>
          </section>

          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4">
            <p className="text-xs font-semibold text-blue-900">
              Policy issuance is a separate step
            </p>
            <p className="mt-1 text-xs leading-relaxed text-blue-800">
              Confirming this payment moves the policy to pending issuance. It
              does not activate insurance coverage.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
