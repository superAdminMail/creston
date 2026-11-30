"use client";

import { useEffect } from "react";
import {
  CheckCircle2,
  FileText,
  ShieldCheck,
  ShieldPlus,
  X,
} from "lucide-react";
import type { Prisma } from "@/generated/prisma";

type InsuranceProductType = "INVESTMENT_ORDER" | "SAVINGS_ACCOUNT";
type InsurancePremiumCalculation = "FIXED" | "PERCENTAGE" | "PROVIDER_QUOTE";
type InsuranceCoverageDuration = "MATCH_PRODUCT_DURATION" | "FIXED_DAYS";

type UserInsurancePlan = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  provider: {
    id: string;
    name: string;
    country: string | null;
    website: string | null;
  } | null;
  providerName: string | null;
  productTypes: InsuranceProductType[];
  premiumCalculation: InsurancePremiumCalculation;
  premiumRate: string | null;
  fixedPremium: string | null;
  minimumPremium: string | null;
  maximumPremium: string | null;
  minimumEligibleAmount: string | null;
  maximumEligibleAmount: string | null;
  coverageDuration: InsuranceCoverageDuration;
  coverageDurationDays: number | null;
  currency: string;
  benefits: Prisma.JsonValue;
  exclusions: Prisma.JsonValue;
  termsVersion: string | null;
  terms: Prisma.JsonValue;
  policyDocument: {
    id: string;
    fileName: string;
    originalName: string | null;
    url: string | null;
    mimeType: string | null;
  } | null;
  createdAt: string;
};

type Props = {
  plan: UserInsurancePlan | null;
  open: boolean;
  onClose: () => void;
  onPurchase?: (plan: UserInsurancePlan) => void;
  isNavigating: boolean;
  purchasingPlanId: string | null;
};

function formatCurrency(value: string | null, currency = "USD") {
  if (!value) return null;

  const amount = Number(value);

  if (!Number.isFinite(amount)) return value;

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString("en-US")}`;
  }
}

function getPremiumLabel(plan: UserInsurancePlan) {
  switch (plan.premiumCalculation) {
    case "FIXED":
      return (
        formatCurrency(plan.fixedPremium, plan.currency) ?? "Fixed premium"
      );

    case "PERCENTAGE":
      return plan.premiumRate
        ? `${Number(plan.premiumRate).toLocaleString("en-US")}%`
        : "Percentage-based";

    case "PROVIDER_QUOTE":
      return "Custom quote";

    default:
      return "Custom premium";
  }
}

function getProductTypeLabel(productType: InsuranceProductType) {
  return productType === "INVESTMENT_ORDER" ? "Investment" : "Savings";
}

function extractJsonItems(value: Prisma.JsonValue | undefined): string[] {
  if (value === null || value === undefined) return [];

  if (typeof value === "string") {
    return value.trim() ? [value] : [];
  }

  if (Array.isArray(value)) {
    return value.flatMap((item) => extractJsonItems(item));
  }

  if (typeof value === "object") {
    return Object.values(value).flatMap((item) => extractJsonItems(item));
  }

  if (typeof value === "boolean") {
    return value ? ["Yes"] : ["No"];
  }

  return [String(value)];
}

function getDurationLabel(plan: UserInsurancePlan) {
  if (plan.coverageDuration === "MATCH_PRODUCT_DURATION") {
    return "Matches product duration";
  }

  if (
    plan.coverageDuration === "FIXED_DAYS" &&
    plan.coverageDurationDays !== null
  ) {
    return `${plan.coverageDurationDays} days`;
  }

  return "Flexible duration";
}

function getEligibilityRange(plan: UserInsurancePlan) {
  const minimum = formatCurrency(plan.minimumEligibleAmount, plan.currency);
  const maximum = formatCurrency(plan.maximumEligibleAmount, plan.currency);

  if (!minimum && !maximum) return "No amount limits specified";

  if (minimum && maximum) return `${minimum} – ${maximum}`;

  if (minimum) return `From ${minimum}`;

  return `Up to ${maximum}`;
}

export default function InsurancePlanDetailsDialog({
  plan,
  open,
  onClose,
  onPurchase,
  isNavigating,
  purchasingPlanId,
}: Props) {
  useEffect(() => {
    if (!open || !plan) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, plan, onClose]);

  if (!open || !plan) return null;

  const benefits = extractJsonItems(plan.benefits);
  const exclusions = extractJsonItems(plan.exclusions);
  const terms = extractJsonItems(plan.terms);

  const documentName =
    plan.policyDocument?.originalName ??
    plan.policyDocument?.fileName ??
    "Policy document";

  const premiumLabel = getPremiumLabel(plan);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="insurance-plan-dialog-title"
        className="flex max-h-[95dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950 sm:max-h-[90dvh] sm:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 px-4 py-4 sm:px-6 sm:py-5 dark:border-slate-800">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
              <ShieldCheck className="h-5 w-5" />
            </div>

            <div className="min-w-0 space-y-1">
              <h2
                id="insurance-plan-dialog-title"
                className="text-base font-semibold tracking-tight text-slate-950 sm:text-lg dark:text-white"
              >
                {plan.name}
              </h2>

              <p className="text-sm text-slate-600 dark:text-slate-400">
                {plan.provider?.name || plan.providerName
                  ? `Provided by ${plan.provider?.name ?? plan.providerName}`
                  : "Insurance provider"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close policy details"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-950 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6 sm:py-6">
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <ShieldPlus className="h-4 w-4 text-sky-600 dark:text-sky-400" />

              <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                Plan overview
              </h3>
            </div>

            {plan.description ? (
              <p className="text-sm leading-7 text-slate-600 dark:text-slate-400">
                {plan.description}
              </p>
            ) : (
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No plan description provided.
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              {plan.productTypes.map((type) => (
                <span
                  key={type}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                >
                  {getProductTypeLabel(type)}
                </span>
              ))}
            </div>

            {plan.provider?.country ? (
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Provider country: {plan.provider.country}
              </p>
            ) : null}

            {plan.provider?.website ? (
              <a
                href={plan.provider.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex text-sm font-medium text-sky-600 hover:underline dark:text-sky-400"
              >
                Visit provider website
              </a>
            ) : null}
          </section>

          <section className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl hidden border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Premium
              </p>

              <p className="mt-2 text-xl font-semibold tracking-tight text-slate-950 dark:text-white">
                {premiumLabel}
              </p>

              {plan.minimumPremium || plan.maximumPremium ? (
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  {formatCurrency(plan.minimumPremium, plan.currency) ??
                    "No minimum"}
                  {" – "}
                  {formatCurrency(plan.maximumPremium, plan.currency) ??
                    "No maximum"}
                </p>
              ) : null}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Eligible amount
              </p>

              <p className="mt-2 text-sm font-semibold text-slate-950 dark:text-white">
                {getEligibilityRange(plan)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Coverage duration
              </p>

              <p className="mt-2 text-sm font-semibold text-slate-950 dark:text-white">
                {getDurationLabel(plan)}
              </p>
            </div>

            <div className="rounded-xl hidden border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Premium method
              </p>

              <p className="mt-2 text-sm font-semibold text-slate-950 dark:text-white">
                {plan.premiumCalculation === "FIXED"
                  ? "Fixed premium"
                  : plan.premiumCalculation === "PERCENTAGE"
                    ? "Percentage-based"
                    : "Provider quote"}
              </p>
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-sky-600 dark:text-sky-400" />

              <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                Benefits
              </h3>
            </div>

            {benefits.length > 0 ? (
              <ul className="space-y-2">
                {benefits.map((benefit, index) => (
                  <li
                    key={`${plan.id}-benefit-${index}`}
                    className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />

                    <span className="text-sm leading-6 text-slate-700 dark:text-slate-300">
                      {benefit}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No benefits have been listed.
              </p>
            )}
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
              Exclusions
            </h3>

            {exclusions.length > 0 ? (
              <ul className="space-y-2">
                {exclusions.map((exclusion, index) => (
                  <li
                    key={`${plan.id}-exclusion-${index}`}
                    className="rounded-xl border border-slate-200 bg-white p-3 text-sm leading-6 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400"
                  >
                    {exclusion}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No exclusions have been listed.
              </p>
            )}
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
              Terms and conditions
            </h3>

            {terms.length > 0 ? (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/70">
                {terms.map((term, index) => (
                  <p
                    key={`${plan.id}-term-${index}`}
                    className="text-sm leading-7 text-slate-600 dark:text-slate-400"
                  >
                    {term}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-600 dark:text-slate-400">
                The plan does not have additional terms displayed here.
              </p>
            )}

            {plan.termsVersion ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Terms version: {plan.termsVersion}
              </p>
            ) : null}
          </section>

          {plan.policyDocument?.url ? (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                Policy document
              </h3>

              <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
                    <FileText className="h-5 w-5" />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-950 dark:text-white">
                      {documentName}
                    </p>

                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Policy document
                    </p>
                  </div>
                </div>

                <a
                  href={plan.policyDocument.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-900"
                >
                  View document
                </a>
              </div>
            </section>
          ) : null}
        </div>

        <footer className="flex shrink-0 flex-col-reverse gap-3 border-t border-slate-200 bg-white px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:border-slate-800 dark:bg-slate-950">
          <button
            type="button"
            onClick={onClose}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 sm:w-auto dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-900"
          >
            Close
          </button>

          {onPurchase ? (
            <button
              type="button"
              onClick={() => onPurchase(plan)}
              disabled={isNavigating || purchasingPlanId !== null}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto dark:bg-sky-500 dark:hover:bg-sky-400"
            >
              {purchasingPlanId === plan.id ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
                  Redirecting...
                </>
              ) : (
                <>
                  Continue to purchase
                  <ShieldCheck className="h-4 w-4" />
                </>
              )}
            </button>
          ) : null}
        </footer>
      </div>
    </div>
  );
}
