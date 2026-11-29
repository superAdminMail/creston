"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  FileText,
  Plus,
  Search,
  ShieldCheck,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import type {
  InsuranceCoverageDuration,
  InsurancePlanStatus,
  InsurancePremiumCalculation,
  InsuranceProductType,
} from "@/generated/prisma";
import { AdminOperationsShell } from "../../../_components/AdminOperationsShell";
import { AdminResponsiveCollectionShell } from "../../../_components/AdminResponsiveCollectionShell";

import { InsurancePlanStatusActions } from "../../_components/InsurancePlanStatusActions";

type InsurancePlanItem = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  productTypes: InsuranceProductType[];
  premiumCalculation: InsurancePremiumCalculation;
  fixedPremium: number | null;
  premiumRate: number | null;
  minimumPremium: number | null;
  maximumPremium: number | null;
  minimumEligibleAmount: number | null;
  maximumEligibleAmount: number | null;
  coverageDuration: InsuranceCoverageDuration;
  coverageDurationDays: number | null;
  currency: string;
  status: InsurancePlanStatus;
  sortOrder: number;
  providerName: string | null;
  policyCount: number;
  createdAt: string;
};

type InsurancePlansStats = {
  total: number;
  active: number;
  draft: number;
  inactive: number;
  archived: number;
};

type InsurancePlansClientProps = {
  plans: InsurancePlanItem[];
  stats: InsurancePlansStats;
};

type PlanFilter = "ALL" | "ACTIVE" | "DRAFT" | "INACTIVE" | "ARCHIVED";

const filters: {
  label: string;
  value: PlanFilter;
}[] = [
  { label: "All plans", value: "ALL" },
  { label: "Active", value: "ACTIVE" },
  { label: "Draft", value: "DRAFT" },
  { label: "Inactive", value: "INACTIVE" },
  { label: "Archived", value: "ARCHIVED" },
];

const statusStyles: Record<string, string> = {
  ACTIVE:
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  DRAFT:
    "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  INACTIVE:
    "border-slate-400/30 bg-slate-500/10 text-slate-600 dark:text-slate-300",
  ARCHIVED:
    "border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-300",
};

function formatCurrency(value: number | null, currency: string) {
  if (value === null) return "—";

  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString()}`;
  }
}

function formatAmountRange(
  minimum: number | null,
  maximum: number | null,
  currency: string,
) {
  if (minimum === null && maximum === null) return "No limit";

  if (minimum !== null && maximum !== null) {
    return `${formatCurrency(minimum, currency)} – ${formatCurrency(maximum, currency)}`;
  }

  if (minimum !== null) {
    return `From ${formatCurrency(minimum, currency)}`;
  }

  return `Up to ${formatCurrency(maximum, currency)}`;
}

function getPremiumLabel(plan: InsurancePlanItem) {
  switch (plan.premiumCalculation) {
    case "FIXED":
      return plan.fixedPremium !== null
        ? formatCurrency(plan.fixedPremium, plan.currency)
        : "Fixed premium not configured";

    case "PERCENTAGE":
      return plan.premiumRate !== null
        ? `${plan.premiumRate}% of eligible amount`
        : "Rate not configured";

    case "PROVIDER_QUOTE":
      return "Provider quotation";

    default:
      return "Not configured";
  }
}

function getCoverageDurationLabel(plan: InsurancePlanItem) {
  if (plan.coverageDuration === "MATCH_PRODUCT_DURATION") {
    return "Matches product duration";
  }

  if (plan.coverageDuration === "FIXED_DAYS") {
    return plan.coverageDurationDays
      ? `${plan.coverageDurationDays} days`
      : "Fixed duration not configured";
  }

  return "Not configured";
}

function getProductTypeLabel(productType: string) {
  switch (productType) {
    case "INVESTMENT_ORDER":
      return "Investment";

    case "SAVINGS_ACCOUNT":
      return "Savings";

    default:
      return productType.replaceAll("_", " ");
  }
}

function StatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant="outline"
      className={
        statusStyles[status] ?? "border-border bg-muted text-muted-foreground"
      }
    >
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </Badge>
  );
}

export default function InsurancePlansClient({
  plans,
  stats,
}: InsurancePlansClientProps) {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<PlanFilter>("ALL");

  const filteredPlans = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return plans.filter((plan) => {
      const matchesFilter =
        activeFilter === "ALL" || plan.status === activeFilter;

      const matchesSearch =
        !normalizedSearch ||
        plan.name.toLowerCase().includes(normalizedSearch) ||
        plan.slug.toLowerCase().includes(normalizedSearch) ||
        plan.providerName?.toLowerCase().includes(normalizedSearch);

      return matchesFilter && matchesSearch;
    });
  }, [plans, search, activeFilter]);

  const columns = [
    {
      key: "plan",
      header: "Insurance plan",
      className: "min-w-[240px] px-5 py-4",
      cellClassName: "px-5 py-4 align-top",
      render: (plan: InsurancePlanItem) => (
        <div className="space-y-1.5">
          <Link
            href={`/account/dashboard/admin/insurance/plans/${plan.id}`}
            className="font-semibold text-slate-950 transition hover:text-primary dark:text-white"
          >
            {plan.name}
          </Link>
          <p className="text-xs text-muted-foreground">{plan.slug}</p>
          {plan.providerName ? (
            <p className="text-xs text-muted-foreground">
              Provider: {plan.providerName}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              No provider assigned
            </p>
          )}
        </div>
      ),
    },
    {
      key: "products",
      header: "Eligible products",
      className: "min-w-[190px] px-5 py-4",
      cellClassName: "px-5 py-4 align-top text-white",
      render: (plan: InsurancePlanItem) => (
        <div className="flex flex-wrap gap-1.5">
          {plan.productTypes.length ? (
            plan.productTypes.map((type) => (
              <Badge key={type} className="font-normal">
                {getProductTypeLabel(type)}
              </Badge>
            ))
          ) : (
            <span className="text-sm text-muted-foreground">
              None configured
            </span>
          )}
        </div>
      ),
    },
    {
      key: "premium",
      header: "Premium",
      className: "min-w-[190px] px-5 py-4",
      cellClassName: "px-5 py-4 align-top",
      render: (plan: InsurancePlanItem) => (
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-950 dark:text-white">
            {getPremiumLabel(plan)}
          </p>
          {plan.premiumCalculation !== "PROVIDER_QUOTE" &&
          (plan.minimumPremium !== null || plan.maximumPremium !== null) ? (
            <p className="text-xs text-muted-foreground">
              Range:{" "}
              {formatAmountRange(
                plan.minimumPremium,
                plan.maximumPremium,
                plan.currency,
              )}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: "coverage",
      header: "Coverage",
      className: "min-w-[200px] px-5 py-4",
      cellClassName: "px-5 py-4 align-top",
      render: (plan: InsurancePlanItem) => (
        <div className="space-y-1.5">
          <p className="text-sm font-medium text-slate-950 dark:text-white">
            {getCoverageDurationLabel(plan)}
          </p>
          <p className="text-xs text-muted-foreground">
            Eligible amount:{" "}
            {formatAmountRange(
              plan.minimumEligibleAmount,
              plan.maximumEligibleAmount,
              plan.currency,
            )}
          </p>
        </div>
      ),
    },
    {
      key: "policies",
      header: "Policies",
      className: "min-w-[100px] px-5 py-4",
      cellClassName: "px-5 py-4 align-top",
      render: (plan: InsurancePlanItem) => (
        <span className="text-sm font-semibold tabular-nums text-slate-950 dark:text-white">
          {plan.policyCount.toLocaleString()}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      className: "min-w-[120px] px-5 py-4",
      cellClassName: "px-5 py-4 align-top",
      render: (plan: InsurancePlanItem) => <StatusBadge status={plan.status} />,
    },
    {
      key: "action",
      header: "Action",
      className: "min-w-[220px] px-5 py-4 text-right",
      cellClassName: "px-5 py-4 text-right align-top",
      render: (plan: InsurancePlanItem) => (
        <div className="flex flex-col items-end gap-2">
          <Link
            href={`/account/dashboard/admin/insurance/plans/${plan.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            Manage
            <ArrowUpRight className="size-3.5" />
          </Link>

          <InsurancePlanStatusActions planId={plan.id} status={plan.status} />
        </div>
      ),
    },
  ];

  return (
    <AdminOperationsShell
      title="Insurance Plans"
      description="Create, configure and manage Havenstone insurance plans, including eligibility, premium calculations, coverage duration and policy availability."
      stats={[
        {
          title: "Total Plans",
          value: stats.total.toLocaleString(),
          hint: "All configured insurance plans",
        },
        {
          title: "Active Plans",
          value: stats.active.toLocaleString(),
          hint: "Currently available plans",
        },
        {
          title: "Draft Plans",
          value: stats.draft.toLocaleString(),
          hint: "Awaiting configuration or activation",
        },
        {
          title: "Inactive / Archived",
          value: (stats.inactive + stats.archived).toLocaleString(),
          hint: "Unavailable plans",
        },
      ]}
    >
      <div className="space-y-5">
        <Card className="border-border/70">
          <CardContent className="space-y-5 p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold tracking-tight">
                  Plan directory
                </h2>
                <p className="text-sm text-muted-foreground">
                  Browse and manage your insurance products.
                </p>
              </div>

              <Button asChild className="w-full sm:w-auto">
                <Link href="/account/dashboard/admin/insurance/plans/new">
                  <Plus className="mr-2 size-4" />
                  Create insurance plan
                </Link>
              </Button>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by plan name, slug or provider..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {filters.map((filter) => {
                const selected = activeFilter === filter.value;

                return (
                  <Button
                    key={filter.value}
                    type="button"
                    size="sm"
                    variant={selected ? "default" : "ghost"}
                    onClick={() => setActiveFilter(filter.value)}
                    className="rounded-full"
                  >
                    {filter.label}
                    {filter.value === "ALL" ? (
                      <span className="ml-1.5 opacity-75">{stats.total}</span>
                    ) : (
                      <span className="ml-1.5 opacity-75 ">
                        {
                          stats[
                            filter.value.toLowerCase() as
                              | "active"
                              | "draft"
                              | "inactive"
                              | "archived"
                          ]
                        }
                      </span>
                    )}
                  </Button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold">
              {filteredPlans.length.toLocaleString()} plan
              {filteredPlans.length === 1 ? "" : "s"} found
            </p>
            <p className="text-xs text-muted-foreground">
              Showing plans matching your current filters.
            </p>
          </div>

          {(search || activeFilter !== "ALL") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setActiveFilter("ALL");
              }}
            >
              Clear filters
            </Button>
          )}
        </div>

        <AdminResponsiveCollectionShell
          items={filteredPlans}
          getItemKey={(plan) => plan.id}
          columns={columns}
          emptyState={
            <Card className="border-border/70 text-center">
              <CardContent className="space-y-3 p-8">
                <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  {plans.length === 0 ? (
                    <ShieldCheck className="size-6" />
                  ) : (
                    <FileText className="size-6" />
                  )}
                </div>

                <h3 className="text-lg font-semibold tracking-tight">
                  {plans.length === 0
                    ? "No insurance plans yet"
                    : "No matching plans found"}
                </h3>

                <p className="mx-auto max-w-md text-sm leading-6 text-muted-foreground">
                  {plans.length === 0
                    ? "Create your first insurance plan to begin configuring coverage for eligible investment orders and savings accounts."
                    : "Try changing your search or status filter to find the insurance plan you are looking for."}
                </p>

                {plans.length === 0 && (
                  <Button asChild className="mt-2">
                    <Link href="/account/dashboard/admin/insurance/plans/new">
                      <Plus className="mr-2 size-4" />
                      Create insurance plan
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          }
        />
      </div>
    </AdminOperationsShell>
  );
}
