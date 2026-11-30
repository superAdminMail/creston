"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  FileText,
  Info,
  Loader2,
  ShieldCheck,
  Wallet,
} from "lucide-react";

import type { InsuranceProductType } from "@/generated/prisma";
import type {
  InsurancePurchasePlanDTO,
  InsurancePurchaseProductDTO,
} from "@/lib/types/insurance/user/insurance-purchase.dto";
import { purchaseInsurancePolicyAction } from "@/actions/user/insurance/purchaseInsurancePolicyAction";
import { toast } from "sonner";
import { getInsurancePricingPreviewAction } from "@/actions/user/insurance/getInsurancePricingPreviewAction";

type InsurancePurchaseClientProps = {
  productType: InsuranceProductType;
  product: InsurancePurchaseProductDTO;
  plans: InsurancePurchasePlanDTO[];
  selectedPlanId: string | null;
};

type InsurancePricingPreview = {
  eligibleAmount: string;
  coverageAmount: string;
  premiumAmount: string;
  coverageDays: number;
  currency: string;
  planId: string;
  planName: string;
  providerName: string | null;
  termsVersion: string | null;
};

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

function formatDuration(days: number | null) {
  if (!days) return "Not specified";

  if (days < 30) {
    return `${days} ${days === 1 ? "day" : "days"}`;
  }

  if (days < 365) {
    const months = Math.round(days / 30);
    return `${months} ${months === 1 ? "month" : "months"}`;
  }

  const years = days / 365;

  return `${Number(years.toFixed(1))} ${years === 1 ? "year" : "years"}`;
}

function SectionList({
  title,
  items,
  emptyMessage,
  icon,
}: {
  title: string;
  items: string[];
  emptyMessage: string;
  icon: "check" | "info";
}) {
  const Icon = icon === "check" ? CheckCircle2 : Info;

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
        {title}
      </h4>

      {items.length > 0 ? (
        <ul className="space-y-2.5">
          {items.map((item, index) => (
            <li
              key={`${title}-${index}`}
              className="flex items-start gap-2.5 text-sm leading-6 text-slate-600 dark:text-slate-300"
            >
              <Icon
                className={`mt-1 size-4 shrink-0 ${
                  icon === "check"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-slate-400"
                }`}
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-400">{emptyMessage}</p>
      )}
    </div>
  );
}

export default function InsurancePurchaseClient({
  productType,
  product,
  plans,
  selectedPlanId,
}: InsurancePurchaseClientProps) {
  const router = useRouter();

  const selectedPlan =
    plans.find((plan) => plan.id === selectedPlanId) ?? plans[0] ?? null;

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [pricingPreview, setPricingPreview] =
    useState<InsurancePricingPreview | null>(null);

  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const isInvestment = productType === "INVESTMENT_ORDER";

  const productLabel = isInvestment ? "Investment order" : "Savings account";

  useEffect(() => {
    if (!selectedPlan) {
      setPricingPreview(null);
      setPreviewError(null);
      setIsLoadingPreview(false);
      return;
    }

    let active = true;

    async function loadPricingPreview() {
      setIsLoadingPreview(true);
      setPricingPreview(null);
      setPreviewError(null);
      setErrorMessage(null);
      setTermsAccepted(false);

      try {
        const result = await getInsurancePricingPreviewAction({
          productType,
          productId: product.id,
          planId: selectedPlan.id,
        });

        if (!active) {
          return;
        }

        if (!result.success) {
          setPreviewError(result.error);
          return;
        }

        setPricingPreview(result.preview);
      } catch {
        if (active) {
          setPreviewError(
            "Unable to calculate your insurance premium. Please try again.",
          );
        }
      } finally {
        if (active) {
          setIsLoadingPreview(false);
        }
      }
    }

    loadPricingPreview();

    return () => {
      active = false;
    };
  }, [productType, product.id, selectedPlan?.id]);

  const coverageDuration = pricingPreview
    ? formatDuration(pricingPreview.coverageDays)
    : "Not available";

  const canContinue = Boolean(
    selectedPlan &&
    pricingPreview &&
    pricingPreview.planId === selectedPlan.id &&
    termsAccepted &&
    !isSubmitting &&
    !isLoadingPreview,
  );

  async function handleContinue() {
    if (
      !selectedPlan ||
      !pricingPreview ||
      pricingPreview.planId !== selectedPlan.id ||
      !termsAccepted ||
      isSubmitting
    ) {
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const result = await purchaseInsurancePolicyAction({
        productType,
        productId: product.id,
        planId: selectedPlan.id,
        acceptedTermsVersion:
          pricingPreview.termsVersion ?? selectedPlan.termsVersion,
        termsAccepted: true,
      });

      if (!result.success) {
        setErrorMessage(result.error);
        return;
      }

      toast.info(
        "Your insurance application has been created. Complete payment to proceed.",
      );

      router.push(result.checkoutUrl);
    } catch {
      setErrorMessage(
        "Something went wrong while creating your insurance application. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRetryPreview() {
    if (!selectedPlan) {
      return;
    }

    setIsLoadingPreview(true);
    setPricingPreview(null);
    setPreviewError(null);
    setTermsAccepted(false);
    setErrorMessage(null);

    try {
      const result = await getInsurancePricingPreviewAction({
        productType,
        productId: product.id,
        planId: selectedPlan.id,
      });

      if (!result.success) {
        setPreviewError(result.error);
        return;
      }

      setPricingPreview(result.preview);
    } catch {
      setPreviewError(
        "Unable to calculate your insurance premium. Please try again.",
      );
    } finally {
      setIsLoadingPreview(false);
    }
  }

  if (!selectedPlan) {
    return (
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center dark:border-slate-700 dark:bg-slate-950">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
            <ShieldCheck className="size-6" />
          </div>

          <h2 className="mt-4 font-semibold text-slate-900 dark:text-white">
            Insurance plan unavailable
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
            The selected insurance plan could not be loaded. Return to the plans
            page and select an available plan.
          </p>

          <Link
            href="/account/dashboard/user/insurance"
            className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            Back to insurance
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:py-9">
      <header className="flex items-center gap-3">
        <Link
          href="/account/dashboard/user/insurance"
          aria-label="Back to insurance overview"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-900"
        >
          <ArrowLeft className="size-4" />
        </Link>

        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-primary">
            Insurance
          </p>

          <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            Review your coverage
          </h1>
        </div>
      </header>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <div className="p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Wallet className="size-4 text-primary" />

            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Insured product
            </h2>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Product type
              </p>

              <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                {productLabel}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Product name
              </p>

              <p className="mt-1.5 break-words text-sm font-semibold text-slate-900 dark:text-white">
                {product.name}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isInvestment ? "Investment amount" : "Account balance"}
              </p>

              <p className="mt-1.5 text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                {formatMoney(product.amount, product.currency)}
              </p>
            </div>
          </div>

          {product.durationDays && (
            <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <CalendarDays className="size-4 shrink-0" />
              Product duration: {formatDuration(product.durationDays)}
            </div>
          )}
        </div>

        <div className="flex items-start gap-3 border-t border-slate-100 bg-sky-50/70 p-4 dark:border-slate-800 dark:bg-sky-500/5">
          <Info className="mt-0.5 size-4 shrink-0 text-sky-600 dark:text-sky-400" />

          <p className="text-xs leading-5 text-sky-800 dark:text-sky-300">
            Insurance is optional and purchased separately from your investment
            or savings product. Your product balance will not be used to pay the
            insurance premium.
          </p>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <div className="p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <ShieldCheck className="size-6" />
              </div>

              <div className="min-w-0">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {selectedPlan.name}
                </h2>

                {pricingPreview?.providerName && (
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Provided by {pricingPreview.providerName}
                  </p>
                )}
              </div>
            </div>

            <div className="inline-flex w-fit items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
              <CheckCircle2 className="size-3.5" />
              Selected coverage
            </div>
          </div>

          {selectedPlan.description && (
            <p className="mt-4 text-sm leading-6 text-slate-500 dark:text-slate-400">
              {selectedPlan.description}
            </p>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Insurance premium
              </p>

              {isLoadingPreview ? (
                <div className="mt-3 flex items-center gap-2 text-sm text-slate-500">
                  <Loader2 className="size-4 animate-spin" />
                  Calculating premium...
                </div>
              ) : pricingPreview ? (
                <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-white">
                  {formatMoney(
                    Number(pricingPreview.premiumAmount),
                    pricingPreview.currency,
                  )}
                </p>
              ) : (
                <p className="mt-2 text-sm font-medium text-slate-400">
                  Pricing unavailable
                </p>
              )}

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Pay separately during checkout
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Coverage duration
              </p>

              <p className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">
                {isLoadingPreview
                  ? "Calculating..."
                  : pricingPreview
                    ? coverageDuration
                    : "Not available"}
              </p>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {selectedPlan.coverageDuration === "MATCH_PRODUCT_DURATION"
                  ? isInvestment
                    ? "Aligned with your investment term"
                    : "Standard savings coverage period"
                  : "Specified by the insurance plan"}
              </p>
            </div>
          </div>

          {pricingPreview && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Coverage amount
                </p>

                <p className="mt-2 text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
                  {formatMoney(
                    Number(pricingPreview.coverageAmount),
                    pricingPreview.currency,
                  )}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Eligible capital
                </p>

                <p className="mt-2 text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
                  {formatMoney(
                    Number(pricingPreview.eligibleAmount),
                    pricingPreview.currency,
                  )}
                </p>
              </div>
            </div>
          )}

          {previewError && (
            <div
              role="alert"
              className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/30"
            >
              <div className="flex items-start gap-3">
                <Info className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />

                <p className="text-sm leading-6 text-amber-800 dark:text-amber-300">
                  {previewError}
                </p>
              </div>

              <button
                type="button"
                onClick={handleRetryPreview}
                disabled={isLoadingPreview}
                className="inline-flex w-fit items-center justify-center gap-2 rounded-lg border border-amber-300 px-3 py-2 text-sm font-medium text-amber-800 transition hover:bg-amber-100 disabled:opacity-50 dark:border-amber-800 dark:text-amber-300 dark:hover:bg-amber-950"
              >
                {isLoadingPreview && (
                  <Loader2 className="size-4 animate-spin" />
                )}
                Retry pricing
              </button>
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setDetailsExpanded((current) => !current)}
            aria-expanded={detailsExpanded}
            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-slate-50 dark:hover:bg-slate-900 sm:px-6"
          >
            <div className="flex items-center gap-3">
              <FileText className="size-4 text-slate-500 dark:text-slate-400" />

              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Coverage details, exclusions and terms
              </span>
            </div>

            {detailsExpanded ? (
              <ChevronUp className="size-4 shrink-0 text-slate-500" />
            ) : (
              <ChevronDown className="size-4 shrink-0 text-slate-500" />
            )}
          </button>

          {detailsExpanded && (
            <div className="space-y-7 border-t border-slate-100 p-5 dark:border-slate-800 sm:p-6">
              <SectionList
                title="Coverage benefits"
                items={selectedPlan.benefits}
                emptyMessage="No benefits have been listed."
                icon="check"
              />

              <SectionList
                title="Exclusions"
                items={selectedPlan.exclusions}
                emptyMessage="No exclusions have been listed."
                icon="info"
              />

              <SectionList
                title="Terms and conditions"
                items={selectedPlan.terms}
                emptyMessage="No terms have been listed."
                icon="info"
              />

              {(pricingPreview?.termsVersion ?? selectedPlan.termsVersion) && (
                <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                  <p className="text-xs text-slate-400">
                    Terms version:{" "}
                    {pricingPreview?.termsVersion ?? selectedPlan.termsVersion}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-6">
        <div>
          <div className="flex items-center gap-2">
            <FileText className="size-4 text-primary" />

            <h2 className="font-semibold text-slate-900 dark:text-white">
              Purchase confirmation
            </h2>
          </div>

          <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
            Confirm your selected coverage and agree to the insurance terms
            before proceeding to payment.
          </p>
        </div>

        <div className="space-y-4">
          <div className="flex items-start justify-between gap-4 text-sm">
            <span className="text-slate-500 dark:text-slate-400">
              Insurance plan
            </span>

            <span className="max-w-[60%] text-right font-medium text-slate-900 dark:text-white">
              {selectedPlan.name}
            </span>
          </div>

          <div className="flex items-start justify-between gap-4 text-sm">
            <span className="text-slate-500 dark:text-slate-400">
              Insured product
            </span>

            <span className="max-w-[60%] text-right font-medium text-slate-900 dark:text-white">
              {product.name}
            </span>
          </div>

          <div className="flex items-start justify-between gap-4 text-sm">
            <span className="text-slate-500 dark:text-slate-400">
              Premium type
            </span>

            <span className="text-right font-medium text-slate-900 dark:text-white">
              {selectedPlan.premiumCalculation === "FIXED"
                ? "Fixed premium"
                : "Percentage-based premium"}
            </span>
          </div>

          <div className="flex items-start justify-between gap-4 text-sm">
            <span className="text-slate-500 dark:text-slate-400">
              Coverage duration
            </span>

            <span className="text-right font-medium text-slate-900 dark:text-white">
              {isLoadingPreview
                ? "Calculating..."
                : pricingPreview
                  ? coverageDuration
                  : "Not available"}
            </span>
          </div>

          {pricingPreview && (
            <div className="flex items-start justify-between gap-4 text-sm">
              <span className="text-slate-500 dark:text-slate-400">
                Coverage amount
              </span>

              <span className="text-right font-medium tabular-nums text-slate-900 dark:text-white">
                {formatMoney(
                  Number(pricingPreview.coverageAmount),
                  pricingPreview.currency,
                )}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Total premium
            </span>

            <span className="text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {isLoadingPreview
                ? "Calculating..."
                : pricingPreview
                  ? formatMoney(
                      Number(pricingPreview.premiumAmount),
                      pricingPreview.currency,
                    )
                  : "Unavailable"}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={termsAccepted}
              disabled={!pricingPreview || isLoadingPreview || isSubmitting}
              onChange={(event) => {
                setTermsAccepted(event.target.checked);
                setErrorMessage(null);
              }}
              className="mt-1 size-4 shrink-0 accent-primary"
            />

            <span className="text-sm leading-6 text-slate-600 dark:text-slate-300">
              I have read and agree to the terms and conditions of{" "}
              <span className="font-semibold text-slate-900 dark:text-white">
                {selectedPlan.name}
              </span>
              {(pricingPreview?.termsVersion ?? selectedPlan.termsVersion) && (
                <>
                  {" "}
                  (version{" "}
                  {pricingPreview?.termsVersion ?? selectedPlan.termsVersion})
                </>
              )}
              .
            </span>
          </label>
        </div>

        {errorMessage && (
          <div
            role="alert"
            aria-live="polite"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
          >
            {errorMessage}
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/account/dashboard/user/insurance"
            aria-disabled={isSubmitting}
            className={`inline-flex items-center justify-center rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900 ${
              isSubmitting ? "pointer-events-none opacity-50" : ""
            }`}
          >
            Cancel
          </Link>

          <button
            type="button"
            onClick={handleContinue}
            disabled={!canContinue}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Creating policy...
              </>
            ) : (
              <>
                Continue to checkout
                <ArrowRight className="size-4" />
              </>
            )}
          </button>
        </div>

        <p className="flex items-center justify-center gap-2 text-center text-xs leading-5 text-slate-400">
          <Clock3 className="size-3.5 shrink-0" />
          Coverage becomes active only after successful payment and policy
          issuance.
        </p>
      </section>
    </main>
  );
}
