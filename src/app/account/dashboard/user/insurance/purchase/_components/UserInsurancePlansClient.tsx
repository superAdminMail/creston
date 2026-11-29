"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  FileText,
  Search,
  ShieldCheck,
  ShieldPlus,
  SlidersHorizontal,
} from "lucide-react";
import InsurancePlanDetailsDialog from "./InsurancePlanDetailsDialog";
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

type ProductFilter = "ALL" | InsuranceProductType;

type Props = {
  plans: UserInsurancePlan[];
  productType: InsuranceProductType;
  productId: string;
};

const PRODUCT_FILTERS: {
  value: ProductFilter;
  label: string;
}[] = [
  { value: "ALL", label: "All plans" },
  { value: "INVESTMENT_ORDER", label: "Investments" },
  { value: "SAVINGS_ACCOUNT", label: "Savings" },
];

function formatCurrency(value: string | null, currency = "USD") {
  if (!value) return null;

  const amount = Number(value);

  if (!Number.isFinite(amount)) return value;

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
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
    const entries = Object.values(value);
    return entries.flatMap((item) => extractJsonItems(item));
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

export default function UserInsurancePlansClient({
  plans,
  productType,
  productId,
}: Props) {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [productFilter, setProductFilter] = useState<ProductFilter>("ALL");
  const [selectedPlan, setSelectedPlan] = useState<UserInsurancePlan | null>(
    null,
  );

  const [isNavigating, startTransition] = useTransition();
  const [purchasingPlanId, setPurchasingPlanId] = useState<string | null>(null);

  const filteredPlans = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return plans.filter((plan) => {
      const providerName = plan.provider?.name ?? plan.providerName ?? "";

      const matchesSearch =
        !normalizedSearch ||
        plan.name.toLowerCase().includes(normalizedSearch) ||
        providerName.toLowerCase().includes(normalizedSearch) ||
        (plan.description ?? "").toLowerCase().includes(normalizedSearch);

      const matchesFilter =
        productFilter === "ALL" || plan.productTypes.includes(productFilter);

      return matchesSearch && matchesFilter;
    });
  }, [plans, search, productFilter]);

  function handlePurchase(plan: UserInsurancePlan) {
    if (isNavigating || purchasingPlanId !== null) return;

    setPurchasingPlanId(plan.id);
    setSelectedPlan(null);

    startTransition(() => {
      router.push(
        `/account/dashboard/user/insurance/purchase?productType=${encodeURIComponent(productType)}&productId=${encodeURIComponent(productId)}&planId=${encodeURIComponent(plan.id)}`,
      );
    });
  }
  return (
    <>
      <div className="space-y-8">
        <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-8">
          <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-sky-500/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-blue-500/10 blur-3xl" />

          <div className="relative">
            <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
              <ShieldCheck size={23} />
            </div>

            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-sky-600 dark:text-sky-400">
              Insurance plans
            </p>

            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
              Find the right protection.
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400 sm:text-base">
              Explore available coverage, compare benefits and eligibility, and
              choose the protection that fits your investment or savings.
            </p>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                Available plans
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                {filteredPlans.length}{" "}
                {filteredPlans.length === 1 ? "plan" : "plans"} displayed
              </p>
            </div>

            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search plans or providers"
                className="h-11 w-full rounded-xl border border-border bg-background pl-10 pr-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="mr-1 flex items-center gap-2 text-sm text-muted-foreground">
              <SlidersHorizontal className="h-4 w-4" />
              Filter
            </div>

            {PRODUCT_FILTERS.map((filter) => {
              const isActive = productFilter === filter.value;

              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setProductFilter(filter.value)}
                  className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                    isActive
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </section>

        {filteredPlans.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
              <ShieldPlus className="h-7 w-7 text-muted-foreground" />
            </div>

            <h3 className="mt-4 font-semibold">No insurance plans found</h3>

            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              {plans.length === 0
                ? "There are currently no insurance plans available. Please check back later."
                : "Try adjusting your search or filter to find available plans."}
            </p>

            {search || productFilter !== "ALL" ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setProductFilter("ALL");
                }}
                className="mt-5 text-sm font-medium text-primary hover:underline"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {filteredPlans.map((plan) => {
              const benefits = extractJsonItems(plan.benefits);

              return (
                <article
                  key={plan.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition duration-200 hover:border-primary/30 hover:shadow-md"
                >
                  <div className="space-y-5 p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <ShieldCheck className="h-6 w-6" />
                      </div>

                      <div className="flex flex-wrap justify-end gap-2">
                        {plan.productTypes.map((planProductType) => (
                          <span
                            key={planProductType}
                            className="rounded-full border border-border bg-muted/50 px-2.5 py-1 text-xs font-medium text-muted-foreground"
                          >
                            {getProductTypeLabel(planProductType)}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-lg font-semibold tracking-tight">
                        {plan.name}
                      </h3>

                      <p className="text-sm text-muted-foreground">
                        {plan.provider?.name || plan.providerName ? (
                          <p className="text-sm text-muted-foreground">
                            Provided by{" "}
                            {plan.provider?.name ?? plan.providerName}
                          </p>
                        ) : null}
                      </p>

                      {plan.description ? (
                        <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">
                          {plan.description}
                        </p>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-xl bg-muted/40 p-4">
                        <p className="text-xs font-medium text-muted-foreground">
                          Premium
                        </p>

                        <p className="mt-1 font-semibold">
                          {getPremiumLabel(plan)}
                        </p>

                        {plan.minimumPremium || plan.maximumPremium ? (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {formatCurrency(
                              plan.minimumPremium,
                              plan.currency,
                            ) ?? "No minimum"}
                            {" – "}
                            {formatCurrency(
                              plan.maximumPremium,
                              plan.currency,
                            ) ?? "No maximum"}
                          </p>
                        ) : null}
                      </div>

                      <div className="rounded-xl bg-muted/40 p-4">
                        <p className="text-xs font-medium text-muted-foreground">
                          Eligible amount
                        </p>

                        <p className="mt-1 text-sm font-semibold">
                          {getEligibilityRange(plan)}
                        </p>
                      </div>
                    </div>

                    {benefits.length > 0 ? (
                      <div className="space-y-2">
                        <p className="text-sm font-medium">Key benefits</p>

                        <ul className="space-y-2">
                          {benefits.slice(0, 3).map((benefit, index) => (
                            <li
                              key={`${plan.id}-benefit-${index}`}
                              className="flex items-start gap-2 text-sm text-muted-foreground"
                            >
                              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                              <span className="line-clamp-2">{benefit}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {plan.policyDocument?.url ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5">
                          <FileText className="h-3.5 w-3.5" />
                          Policy document available
                        </span>
                      ) : null}

                      <span className="rounded-lg border border-border px-2.5 py-1.5">
                        {getDurationLabel(plan)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-auto border-t border-border bg-muted/20 p-4 sm:p-5">
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <button
                        type="button"
                        onClick={() => setSelectedPlan(plan)}
                        className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-muted/20 px-4 text-sm font-medium transition hover:bg-muted/40 hover:text-slate-800"
                      >
                        <FileText className="h-4 w-4" />
                        View policy
                      </button>

                      <button
                        type="button"
                        onClick={() => handlePurchase(plan)}
                        disabled={isNavigating || purchasingPlanId !== null}
                        className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {purchasingPlanId === plan.id ? (
                          <>
                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
                            Redirecting...
                          </>
                        ) : (
                          <>
                            Continue to purchase
                            <ArrowRight className="h-4 w-4" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <InsurancePlanDetailsDialog
        plan={selectedPlan}
        open={selectedPlan !== null}
        onClose={() => setSelectedPlan(null)}
        onPurchase={handlePurchase}
        isNavigating={isNavigating}
        purchasingPlanId={purchasingPlanId}
      />
    </>
  );
}
