"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bitcoin,
  Check,
  CheckCircle2,
  Copy,
  Landmark,
  Loader2,
  ShieldCheck,
  Wallet,
  XCircle,
  Clock3,
  AlertCircle,
  ArrowRight,
  CreditCard,
  ReceiptText,
} from "lucide-react";
import { toast } from "sonner";

import SharedPaymentProofModal, {
  type PaymentProofSubmitInput,
} from "@/components/payments/SharedPaymentProofModal";
import CryptoQRCode from "@/components/payments/CryptoQRCode";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/formatters/formatters";
import { cn } from "@/lib/utils";
import type { CheckoutFundingMethodType } from "@/lib/types/payments/checkout.types";
import type { InsuranceCheckoutDetails } from "../_lib/getInsuranceCheckoutDetails";

type Props = {
  details: InsuranceCheckoutDetails;
  fundingMethodType: CheckoutFundingMethodType;
};

type PaymentStatus = NonNullable<InsuranceCheckoutDetails["payment"]>["status"];

function SummaryItem({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "min-w-0 rounded-xl border p-4",
        highlight
          ? "border-sky-200 bg-sky-50 dark:border-sky-400/20 dark:bg-sky-400/[0.07]"
          : "border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-white/[0.035]",
      )}
    >
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p
        className={cn(
          "mt-2 break-words text-sm font-semibold leading-5",
          highlight
            ? "text-sky-800 dark:text-sky-200"
            : "text-slate-950 dark:text-white",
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
  step,
}: {
  icon: typeof Wallet;
  title: string;
  description?: string;
  step?: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
        <Icon className="h-5 w-5" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold tracking-tight text-slate-950 dark:text-white sm:text-base">
            {title}
          </h2>
          {step && (
            <Badge
              variant="outline"
              className="rounded-full border-slate-200 px-2 py-0 text-[10px] font-semibold text-slate-500 dark:border-white/10 dark:text-slate-400"
            >
              {step}
            </Badge>
          )}
        </div>

        {description && (
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

function FundingMethodCard({
  selected,
  title,
  description,
  icon,
  onClick,
}: {
  selected: boolean;
  title: string;
  description: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex min-h-[140px] w-full flex-col rounded-2xl border p-4 text-left transition-all",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2",
        selected
          ? "border-sky-500 bg-sky-50 shadow-sm dark:border-sky-400/70 dark:bg-sky-400/[0.08]"
          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.025] dark:hover:bg-white/[0.05]",
      )}
    >
      <div className="flex w-full items-start justify-between gap-3">
        <div
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-xl",
            selected
              ? "bg-sky-100 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300"
              : "bg-slate-100 text-slate-600 dark:bg-white/[0.07] dark:text-slate-300",
          )}
        >
          {icon}
        </div>

        <div
          className={cn(
            "flex h-6 w-6 items-center justify-center rounded-full border",
            selected
              ? "border-sky-600 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-slate-950"
              : "border-slate-300 text-transparent dark:border-slate-600",
          )}
        >
          <Check className="h-3.5 w-3.5" />
        </div>
      </div>

      <div className="mt-4">
        <p className="text-sm font-semibold text-slate-950 dark:text-white">
          {title}
        </p>
        <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">
          {description}
        </p>
      </div>
    </button>
  );
}

function getPaymentStatus(status: PaymentStatus) {
  switch (status) {
    case "SUCCEEDED":
      return {
        title: "Premium payment received",
        description:
          "Your payment has been confirmed. Your policy is awaiting administrator issuance.",
        className:
          "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-400/20 dark:bg-emerald-400/[0.06] dark:text-emerald-200",
        icon: <CheckCircle2 className="h-5 w-5" />,
        label: "Payment confirmed",
      };

    case "PENDING_REVIEW":
    case "PROCESSING":
      return {
        title: "Payment under review",
        description:
          "Your payment submission is being verified. You do not need to submit another payment.",
        className:
          "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/[0.06] dark:text-amber-200",
        icon: <Loader2 className="h-5 w-5" />,
        label: "Under review",
      };

    case "REFUNDED":
    case "PARTIALLY_REFUNDED":
      return {
        title: "Payment refunded",
        description:
          "This insurance payment has been refunded. Please contact support for assistance.",
        className:
          "border-slate-200 bg-slate-50 text-slate-800 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200",
        icon: <Wallet className="h-5 w-5" />,
        label: "Refunded",
      };

    case "FAILED":
    case "CANCELLED":
      return {
        title: "Payment unsuccessful",
        description:
          "This payment attempt was not completed. Please contact support before trying again.",
        className:
          "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-400/20 dark:bg-rose-400/[0.06] dark:text-rose-200",
        icon: <XCircle className="h-5 w-5" />,
        label: "Unsuccessful",
      };

    default:
      return {
        title: "Payment required",
        description:
          "Complete your insurance premium payment to proceed to policy issuance.",
        className:
          "border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-400/20 dark:bg-sky-400/[0.06] dark:text-sky-200",
        icon: <ShieldCheck className="h-5 w-5" />,
        label: "Payment required",
      };
  }
}

function getPolicyOutcome(
  status: InsuranceCheckoutDetails["policy"]["status"],
) {
  switch (status) {
    case "PAYMENT_PROCESSING":
      return {
        eyebrow: "Payment verification",
        title: "Your payment is being reviewed",
        description:
          "We have received your payment submission. Our team is verifying it. Please do not make another payment while this review is ongoing.",
        className:
          "border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-400/20 dark:bg-amber-400/[0.06] dark:text-amber-100",
        icon: <Clock3 className="h-6 w-6" />,
        label: "Payment under review",
      };

    case "PENDING_ISSUANCE":
      return {
        eyebrow: "Payment confirmed",
        title: "Your policy is awaiting issuance",
        description:
          "Your insurance premium has been confirmed. Our administration team will complete the policy issuance. Your coverage is not active until issuance is completed.",
        className:
          "border-sky-200 bg-sky-50 text-sky-950 dark:border-sky-400/20 dark:bg-sky-400/[0.06] dark:text-sky-100",
        icon: <ShieldCheck className="h-6 w-6" />,
        label: "Awaiting issuance",
      };

    case "ACTIVE":
      return {
        eyebrow: "Coverage active",
        title: "Your insurance policy is active",
        description:
          "Your policy has been issued and your insurance coverage is active. You can refer to your policy number when making an enquiry or contacting support.",
        className:
          "border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-400/20 dark:bg-emerald-400/[0.06] dark:text-emerald-100",
        icon: <CheckCircle2 className="h-6 w-6" />,
        label: "Active policy",
      };

    case "PAYMENT_FAILED":
      return {
        eyebrow: "Payment unsuccessful",
        title: "Your insurance payment was unsuccessful",
        description:
          "We could not confirm this insurance payment. Please contact support if you need assistance with this application.",
        className:
          "border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-400/20 dark:bg-rose-400/[0.06] dark:text-rose-100",
        icon: <XCircle className="h-6 w-6" />,
        label: "Payment failed",
      };

    case "DECLINED":
      return {
        eyebrow: "Application decision",
        title: "Your insurance application was declined",
        description:
          "This insurance application was declined by our administration team. Please contact support if you need further clarification.",
        className:
          "border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-400/20 dark:bg-rose-400/[0.06] dark:text-rose-100",
        icon: <XCircle className="h-6 w-6" />,
        label: "Application declined",
      };

    case "CANCELLED":
      return {
        eyebrow: "Policy cancelled",
        title: "This insurance policy has been cancelled",
        description:
          "This policy is no longer active. Contact support if you need assistance or have questions about the cancellation.",
        className:
          "border-slate-200 bg-slate-50 text-slate-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200",
        icon: <AlertCircle className="h-6 w-6" />,
        label: "Cancelled",
      };

    case "EXPIRED":
      return {
        eyebrow: "Coverage ended",
        title: "This insurance policy has expired",
        description:
          "The coverage period for this policy has ended. Contact support if you need assistance with your policy.",
        className:
          "border-slate-200 bg-slate-50 text-slate-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200",
        icon: <AlertCircle className="h-6 w-6" />,
        label: "Expired",
      };

    default:
      return {
        eyebrow: "Insurance premium",
        title: "Complete your insurance payment",
        description:
          "Pay the full premium for your selected insurance policy. Coverage begins only after payment confirmation and policy issuance.",
        className:
          "border-sky-200 bg-sky-50 text-sky-950 dark:border-sky-400/20 dark:bg-sky-400/[0.06] dark:text-sky-100",
        icon: <ShieldCheck className="h-6 w-6" />,
        label: "Payment required",
      };
  }
}

function PolicySummary({ details }: { details: InsuranceCheckoutDetails }) {
  return (
    <Card className="overflow-hidden rounded-2xl border-slate-200 shadow-sm dark:border-white/10">
      <div className="border-b border-slate-100 bg-gradient-to-br from-sky-50 via-white to-white p-5 dark:border-white/10 dark:from-sky-400/[0.08] dark:via-slate-950 dark:to-slate-950 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-sky-800 dark:text-sky-300">
                Insurance policy
              </p>
            </div>

            <h1 className="mt-4 break-words text-xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-2xl">
              {details.policy.planName}
            </h1>

            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {details.policy.productName}
            </p>
          </div>

          <div className="w-full shrink-0 rounded-2xl border border-sky-200 bg-white p-4 shadow-sm dark:border-sky-400/20 dark:bg-white/[0.04] sm:w-auto sm:min-w-[210px]">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              Premium amount
            </p>
            <p className="mt-2 break-words text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
              {formatCurrency(
                details.policy.premiumAmount,
                details.policy.currency,
              )}
            </p>
          </div>
        </div>
      </div>

      <CardContent className="space-y-4 p-4 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-3">
          <SummaryItem
            label="Policy number"
            value={details.policy.policyNumber}
          />
          <SummaryItem label="Insurance plan" value={details.policy.planName} />
          <SummaryItem
            label="Coverage amount"
            value={formatCurrency(
              details.policy.coverageAmount,
              details.policy.currency,
            )}
            highlight
          />
        </div>

        <SummaryItem
          label="Covered product"
          value={details.policy.productName}
        />
      </CardContent>
    </Card>
  );
}

function PolicyOutcome({ details }: { details: InsuranceCheckoutDetails }) {
  const outcome = getPolicyOutcome(details.policy.status);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 px-3 sm:space-y-6 sm:px-4 md:px-6">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Insurance
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
          Your policy details
        </h1>
        <p className="text-sm text-muted-foreground">
          Review your insurance policy and payment outcome.
        </p>
      </div>

      <PolicySummary details={details} />

      <Card className="overflow-hidden rounded-2xl border-slate-200 shadow-sm dark:border-white/10">
        <CardContent className="space-y-5 p-5 sm:p-7">
          <div
            className={cn(
              "flex items-start gap-3 rounded-2xl border p-4 sm:p-5",
              outcome.className,
            )}
          >
            <div className="mt-0.5 shrink-0">{outcome.icon}</div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] opacity-70">
                {outcome.eyebrow}
              </p>
              <h2 className="mt-2 text-base font-bold sm:text-lg">
                {outcome.title}
              </h2>
              <p className="mt-2 text-sm leading-6 opacity-80">
                {outcome.description}
              </p>
            </div>
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Policy and payment information
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <SummaryItem
                label="Policy number"
                value={details.policy.policyNumber}
              />
              <SummaryItem
                label="Policy status"
                value={outcome.label}
                highlight={details.policy.status === "ACTIVE"}
              />
              {details.payment ? (
                <>
                  <SummaryItem
                    label="Payment reference"
                    value={details.payment.reference}
                  />
                  <SummaryItem
                    label="Payment amount"
                    value={formatCurrency(
                      details.payment.amount,
                      details.payment.currency,
                    )}
                  />
                </>
              ) : null}
              {details.payment?.paidAt ? (
                <SummaryItem
                  label="Payment confirmed"
                  value={new Date(details.payment.paidAt).toLocaleDateString(
                    undefined,
                    {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    },
                  )}
                />
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-4 text-xs font-medium text-slate-600 dark:border-white/10 dark:bg-white/[0.025] dark:text-slate-300">
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <span>Secure insurance policy management</span>
      </div>
    </div>
  );
}

export default function InsuranceFundingClient({
  details,
  fundingMethodType,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [selectedFundingMethod, setSelectedFundingMethod] =
    useState<CheckoutFundingMethodType>(fundingMethodType);

  const [proofOpen, setProofOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const paymentMethod = details.paymentMethod;

  if (!details.canPay || !details.payment) {
    return <PolicyOutcome details={details} />;
  }

  const payment = details.payment;

  const isPaymentComplete = payment.status === "SUCCEEDED";
  const isPaymentUnderReview =
    payment.status === "PENDING_REVIEW" || payment.status === "PROCESSING";

  const canSubmitProof =
    details.canPay &&
    !isPaymentComplete &&
    !isPaymentUnderReview &&
    payment.status !== "REFUNDED" &&
    payment.status !== "PARTIALLY_REFUNDED" &&
    payment.status !== "FAILED" &&
    payment.status !== "CANCELLED";

  const isBankTransfer = selectedFundingMethod === "BANK_TRANSFER";
  const isCrypto = selectedFundingMethod === "CRYPTO_PROVIDER";

  const status = getPaymentStatus(payment.status);

  function updateFundingMethod(next: CheckoutFundingMethodType) {
    setSelectedFundingMethod(next);

    const params = new URLSearchParams(searchParams.toString());
    params.set("fundingMethodType", next);

    router.replace(`?${params.toString()}`, { scroll: false });
    router.refresh();
  }

  async function handleCopy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setIsCopied(true);
      toast.success("Copied to clipboard.");

      window.setTimeout(() => setIsCopied(false), 2000);
    } catch {
      toast.error("Unable to copy details.");
    }
  }

  async function handleSubmitProof(input: PaymentProofSubmitInput) {
    const { submitInsurancePaymentProof } =
      await import("@/actions/user/insurance/submitInsurancePaymentProof");

    const result = await submitInsurancePaymentProof({
      insurancePolicyId: details.policy.id,
      insurancePaymentId: payment.id,
      platformPaymentMethodId: paymentMethod?.id ?? null,
      proofMode: selectedFundingMethod,
      ...input,
    });

    if (result.ok) {
      router.refresh();
    }

    return result;
  }

  const isBankDetailsAvailable = Boolean(paymentMethod?.accountNumber);
  const isCryptoAddressAvailable = Boolean(paymentMethod?.walletAddress);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 px-3 pb-8 sm:space-y-6 sm:px-4 md:px-6">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Insurance
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
          Complete your insurance payment
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
          Review your premium, choose a payment method, and submit your payment
          proof to complete the process.
        </p>
      </div>

      <Card className="overflow-hidden rounded-2xl border-slate-200 shadow-sm dark:border-white/10">
        <div className="border-b border-slate-100 bg-gradient-to-br from-sky-50 via-white to-white p-5 dark:border-white/10 dark:from-sky-400/[0.08] dark:via-slate-950 dark:to-slate-950 sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-sky-800 dark:text-sky-300">
                  Insurance premium
                </p>
              </div>

              <h2 className="mt-4 break-words text-xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-2xl">
                {details.policy.planName}
              </h2>

              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {details.policy.productName}
              </p>
            </div>

            <div className="w-full shrink-0 rounded-2xl border border-sky-200 bg-white p-4 shadow-sm dark:border-sky-400/20 dark:bg-white/[0.04] sm:w-auto sm:min-w-[210px]">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                Premium payable
              </p>
              <p className="mt-2 break-words text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
                {formatCurrency(payment.amount, payment.currency)}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Full payment only
              </p>
            </div>
          </div>
        </div>

        <CardContent className="space-y-4 p-4 sm:p-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <SummaryItem
              label="Policy number"
              value={details.policy.policyNumber}
            />
            <SummaryItem
              label="Insurance plan"
              value={details.policy.planName}
            />
            <SummaryItem
              label="Coverage amount"
              value={formatCurrency(
                details.policy.coverageAmount,
                details.policy.currency,
              )}
              highlight
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <SummaryItem
              label="Covered product"
              value={details.policy.productName}
            />
            <SummaryItem label="Payment reference" value={payment.reference} />
          </div>
        </CardContent>
      </Card>

      <div
        className={cn(
          "flex items-start gap-3 rounded-2xl border p-4",
          status.className,
        )}
      >
        <div className="mt-0.5 shrink-0">{status.icon}</div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold">{status.title}</p>
            <Badge
              variant="outline"
              className="rounded-full border-current/20 text-[10px] font-semibold"
            >
              {status.label}
            </Badge>
          </div>
          <p className="mt-1 text-xs leading-5 opacity-80">
            {status.description}
          </p>
        </div>
      </div>

      {canSubmitProof ? (
        <div className="space-y-5">
          <Card className="rounded-2xl border-slate-200 shadow-sm dark:border-white/10">
            <CardHeader className="p-4 sm:p-6">
              <SectionHeading
                icon={Wallet}
                title="Choose a payment method"
                description="Select how you want to pay your insurance premium."
                step="Step 1"
              />
            </CardHeader>

            <CardContent className="grid gap-3 px-4 pb-4 sm:grid-cols-2 sm:px-6 sm:pb-6">
              <FundingMethodCard
                selected={isBankTransfer}
                title="Bank transfer"
                description="Pay directly to the designated bank account."
                icon={<Landmark className="h-5 w-5" />}
                onClick={() => updateFundingMethod("BANK_TRANSFER")}
              />

              <FundingMethodCard
                selected={isCrypto}
                title="Cryptocurrency"
                description="Pay using the supported cryptocurrency wallet."
                icon={<Bitcoin className="h-5 w-5" />}
                onClick={() => updateFundingMethod("CRYPTO_PROVIDER")}
              />
            </CardContent>
          </Card>

          <Card className="overflow-hidden rounded-2xl border-slate-200 shadow-sm dark:border-white/10">
            <CardHeader className="border-b border-slate-100 p-4 dark:border-white/10 sm:p-6">
              <SectionHeading
                icon={CreditCard}
                title={
                  isBankTransfer
                    ? "Bank transfer details"
                    : "Crypto payment details"
                }
                description="Use the details below to complete your transfer."
                step="Step 2"
              />
            </CardHeader>

            <CardContent className="space-y-5 p-4 sm:p-6">
              <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 dark:border-sky-400/20 dark:bg-sky-400/[0.06]">
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-sky-700 dark:text-sky-300">
                  Exact amount to pay
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                  <p className="break-words text-2xl font-bold tracking-tight text-sky-950 dark:text-sky-100 sm:text-3xl">
                    {formatCurrency(payment.amount, payment.currency)}
                  </p>
                  <Badge className="rounded-full bg-sky-100 text-sky-800 hover:bg-sky-100 dark:bg-sky-400/10 dark:text-sky-200">
                    Full payment
                  </Badge>
                </div>
              </div>

              {isBankTransfer ? (
                isBankDetailsAvailable ? (
                  <div className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      {paymentMethod?.bankName ? (
                        <SummaryItem
                          label="Bank"
                          value={paymentMethod.bankName}
                        />
                      ) : null}

                      {paymentMethod?.accountName ? (
                        <SummaryItem
                          label="Account name"
                          value={paymentMethod.accountName}
                        />
                      ) : null}

                      {paymentMethod?.accountNumber ? (
                        <SummaryItem
                          label="Account number"
                          value={paymentMethod.accountNumber}
                          highlight
                        />
                      ) : null}

                      {paymentMethod?.routingNumber ? (
                        <SummaryItem
                          label="Routing number"
                          value={paymentMethod.routingNumber}
                        />
                      ) : null}

                      {paymentMethod?.reference ? (
                        <SummaryItem
                          label="Transfer reference"
                          value={paymentMethod.reference}
                        />
                      ) : null}
                    </div>

                    {paymentMethod?.instructions ? (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.035]">
                        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                          Transfer instructions
                        </p>
                        <p className="whitespace-pre-line text-sm leading-6 text-slate-700 dark:text-slate-300">
                          {paymentMethod.instructions}
                        </p>
                      </div>
                    ) : null}

                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 w-full rounded-xl"
                      onClick={() =>
                        void handleCopy(paymentMethod?.accountNumber ?? "")
                      }
                    >
                      {isCopied ? (
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                      ) : (
                        <Copy className="mr-2 h-4 w-4" />
                      )}
                      {isCopied ? "Copied" : "Copy account number"}
                    </Button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/[0.06] dark:text-amber-100">
                    Bank transfer details are currently unavailable. Please
                    contact support before making a payment.
                  </div>
                )
              ) : isCryptoAddressAvailable ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Wallet address
                    </p>
                    <p className="break-all rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm font-medium leading-6 text-slate-900 dark:border-white/10 dark:bg-slate-900/70 dark:text-white">
                      {paymentMethod?.walletAddress}
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 w-full rounded-xl"
                    onClick={() =>
                      void handleCopy(paymentMethod?.walletAddress ?? "")
                    }
                  >
                    {isCopied ? (
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                    ) : (
                      <Copy className="mr-2 h-4 w-4" />
                    )}
                    {isCopied ? "Copied" : "Copy wallet address"}
                  </Button>

                  <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-white/10 dark:bg-slate-900/50">
                    <div className="text-center">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        Scan wallet address
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Use your wallet application to scan this QR code.
                      </p>
                    </div>
                    <CryptoQRCode
                      address={paymentMethod?.walletAddress ?? ""}
                      amount={payment.amount}
                    />
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/[0.06] dark:text-amber-100">
                  The crypto wallet details are currently unavailable. Please
                  contact support before sending funds.
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="overflow-hidden rounded-2xl border-slate-200 shadow-sm dark:border-white/10">
            <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300">
                  <ReceiptText className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-950 dark:text-white">
                    Already made your payment?
                  </p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Submit your receipt and payment details for verification.
                  </p>
                </div>
              </div>

              <Button
                type="button"
                onClick={() => setProofOpen(true)}
                disabled={
                  !paymentMethod ||
                  (isBankTransfer && !isBankDetailsAvailable) ||
                  (isCrypto && !isCryptoAddressAvailable)
                }
                className="h-11 w-full shrink-0 rounded-xl bg-slate-950 font-semibold text-white hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-400 sm:w-auto"
              >
                Submit Payment Proof
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-4 text-xs font-medium text-slate-600 dark:border-white/10 dark:bg-white/[0.025] dark:text-slate-300">
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <span>Secure insurance premium payment</span>
      </div>

      <SharedPaymentProofModal
        open={proofOpen}
        onOpenChange={setProofOpen}
        title="Submit insurance payment proof"
        description="Attach your payment receipt for verification. Your policy will remain pending until payment confirmation and administrator issuance."
        defaultAmount={payment.amount}
        amountLabel={`Premium amount (${payment.currency})`}
        amountMin={payment.amount}
        amountMax={payment.amount}
        amountReadOnly
        submitLabel="Submit payment proof"
        mode={
          selectedFundingMethod === "CRYPTO_PROVIDER"
            ? "CRYPTO_PROVIDER"
            : "BANK_TRANSFER"
        }
        submit={async (input) => {
          try {
            return await handleSubmitProof(input);
          } catch {
            toast.error("Unable to submit insurance payment proof.");

            return {
              ok: false,
              message: "Unable to submit insurance payment proof.",
            };
          }
        }}
      />
    </div>
  );
}
