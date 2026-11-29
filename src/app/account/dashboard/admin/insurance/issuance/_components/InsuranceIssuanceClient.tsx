"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  Clock3,
  FileText,
  PiggyBank,
  Search,
  ShieldCheck,
  Wallet,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { AdminOperationsShell } from "../../../_components/AdminOperationsShell";

type IssuancePolicy = {
  id: string;
  policyNumber: string;
  status: string;
  customerName: string;
  customerEmail: string;
  planName: string;
  productType: "INVESTMENT" | "SAVINGS" | "UNKNOWN";
  productReference: string | null;
  premiumAmount: number;
  coverageAmount: number;
  currency: string;
  purchasedAt: string;
  paymentConfirmedAt: string;
  amountReceived: number;
};

type Props = {
  policies: IssuancePolicy[];
};

function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatReference(value: string | null) {
  if (!value) return "Reference unavailable";
  return `${value.slice(0, 8)}...`;
}

function SummaryCard({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string;
  value: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
          <Icon className="size-5" />
        </div>
      </div>

      <p className="mt-4 text-2xl font-bold tracking-tight text-foreground">
        {value}
      </p>

      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

function ProductType({ type }: { type: IssuancePolicy["productType"] }) {
  const config = {
    INVESTMENT: {
      label: "Investment",
      icon: BriefcaseBusiness,
      className: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300",
    },
    SAVINGS: {
      label: "Savings",
      icon: PiggyBank,
      className:
        "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300",
    },
    UNKNOWN: {
      label: "Product",
      icon: FileText,
      className:
        "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    },
  }[type];

  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${config.className}`}
    >
      <Icon className="size-3.5" />
      {config.label}
    </span>
  );
}

function EmptyState({ searching }: { searching: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
      <div className="rounded-2xl bg-muted p-4 text-muted-foreground">
        <ShieldCheck className="size-8" />
      </div>

      <h3 className="mt-4 text-base font-semibold text-foreground">
        {searching ? "No matching policies" : "No policies awaiting issuance"}
      </h3>

      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        {searching
          ? "Try another policy number, customer name, email address or insurance plan."
          : "Paid insurance policies will appear here once their payments have been successfully confirmed."}
      </p>
    </div>
  );
}

export default function InsuranceIssuanceClient({ policies }: Props) {
  const [search, setSearch] = useState("");

  const filteredPolicies = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return policies;

    return policies.filter((policy) =>
      [
        policy.policyNumber,
        policy.customerName,
        policy.customerEmail,
        policy.planName,
        policy.productType,
      ].some((value) => value.toLowerCase().includes(query)),
    );
  }, [policies, search]);

  const totalPremiumReceived = policies.reduce(
    (total, policy) => total + policy.amountReceived,
    0,
  );

  const totalCoverageAwaiting = policies.reduce(
    (total, policy) => total + policy.coverageAmount,
    0,
  );

  const currencies = [...new Set(policies.map((policy) => policy.currency))];
  const hasMultipleCurrencies = currencies.length > 1;

  const formatAggregate = (amount: number) => {
    if (hasMultipleCurrencies) return "Multiple currencies";

    return formatMoney(amount, currencies[0] ?? "USD");
  };

  return (
    <AdminOperationsShell
      title="Insurance Issuance"
      description="Review confirmed insurance payments and manage policies awaiting issuance."
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <SummaryCard
            label="Pending issuance"
            value={policies.length.toLocaleString()}
            description="Paid policies awaiting activation"
            icon={Clock3}
          />

          <SummaryCard
            label="Premium received"
            value={formatAggregate(totalPremiumReceived)}
            description="Successful payments in this queue"
            icon={Wallet}
          />

          <SummaryCard
            label="Coverage awaiting activation"
            value={formatAggregate(totalCoverageAwaiting)}
            description="Total insured value awaiting issuance"
            icon={ShieldCheck}
          />
        </div>

        <section className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm">
          <div className="flex flex-col gap-4 border-b border-border/70 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-foreground">
                Pending issuance queue
              </h2>
              <p className="text-sm text-muted-foreground">
                Policies with confirmed successful payments.
              </p>
            </div>

            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search policies or customers..."
                className="pl-9"
              />
            </div>
          </div>

          {filteredPolicies.length === 0 ? (
            <div className="p-5">
              <EmptyState searching={Boolean(search.trim())} />
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[1050px] text-left">
                  <thead className="bg-muted/40">
                    <tr className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <th className="px-5 py-4">Policy / Customer</th>
                      <th className="px-5 py-4">Insurance plan</th>
                      <th className="px-5 py-4">Covered product</th>
                      <th className="px-5 py-4">Premium received</th>
                      <th className="px-5 py-4">Coverage</th>
                      <th className="px-5 py-4">Payment confirmed</th>
                      <th className="px-5 py-4 text-right">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-border/70">
                    {filteredPolicies.map((policy) => (
                      <tr
                        key={policy.id}
                        className="align-top transition hover:bg-muted/20"
                      >
                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold text-foreground">
                            {policy.policyNumber}
                          </p>
                          <p className="mt-1 text-sm text-foreground">
                            {policy.customerName}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {policy.customerEmail}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm font-medium text-foreground">
                            {policy.planName}
                          </p>
                          <span className="mt-1 inline-flex rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">
                            Pending issuance
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <ProductType type={policy.productType} />
                          {policy.productReference && (
                            <p className="mt-1.5 text-xs text-muted-foreground">
                              {formatReference(policy.productReference)}
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold tabular-nums text-foreground">
                            {formatMoney(
                              policy.amountReceived,
                              policy.currency,
                            )}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold tabular-nums text-foreground">
                            {formatMoney(
                              policy.coverageAmount,
                              policy.currency,
                            )}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm text-foreground">
                            {formatDate(policy.paymentConfirmedAt)}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Purchased {formatDate(policy.purchasedAt)}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-right">
                          <Link
                            href={`/account/dashboard/admin/insurance/policies/${policy.id}`}
                            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90"
                          >
                            Review policy
                            <ArrowUpRight className="size-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-border/70 lg:hidden">
                {filteredPolicies.map((policy) => (
                  <article key={policy.id} className="space-y-4 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground">
                          {policy.policyNumber}
                        </p>
                        <p className="mt-1 text-sm text-foreground">
                          {policy.customerName}
                        </p>
                        <p className="mt-0.5 break-all text-xs text-muted-foreground">
                          {policy.customerEmail}
                        </p>
                      </div>

                      <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">
                        Pending issuance
                      </span>
                    </div>

                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-foreground">
                        {policy.planName}
                      </p>
                      <ProductType type={policy.productType} />
                    </div>

                    <div className="grid grid-cols-2 gap-4 rounded-xl bg-muted/40 p-3">
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Premium received
                        </p>
                        <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                          {formatMoney(policy.amountReceived, policy.currency)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-muted-foreground">
                          Coverage amount
                        </p>
                        <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                          {formatMoney(policy.coverageAmount, policy.currency)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="size-3.5" />
                        Purchased {formatDate(policy.purchasedAt)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock3 className="size-3.5" />
                        Paid {formatDate(policy.paymentConfirmedAt)}
                      </span>
                    </div>

                    <Link
                      href={`/account/dashboard/admin/insurance/policies/${policy.id}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
                    >
                      Review policy
                      <ArrowUpRight className="size-4" />
                    </Link>
                  </article>
                ))}
              </div>
            </>
          )}

          {filteredPolicies.length > 0 && (
            <div className="border-t border-border/70 px-5 py-3">
              <p className="text-xs text-muted-foreground">
                Showing {filteredPolicies.length.toLocaleString()} of{" "}
                {policies.length.toLocaleString()} pending policies
              </p>
            </div>
          )}
        </section>
      </div>
    </AdminOperationsShell>
  );
}
