"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  Search,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { InsurancePolicyStatusDTO } from "@/lib/types/insurance/insurance-plan.dto";
import {
  InsurancePoliciesPageDTO,
  InsurancePolicyDirectoryItemDTO,
} from "@/lib/types/insurance/insurance-policy.dto";

type InsurancePoliciesClientProps = InsurancePoliciesPageDTO;

type PolicyFilter = "ALL" | InsurancePolicyStatusDTO;

const PAGE_SIZE = 10;

const filters: { label: string; value: PolicyFilter }[] = [
  { label: "All policies", value: "ALL" },
  { label: "Pending payment", value: "PENDING_PAYMENT" },
  { label: "Processing", value: "PAYMENT_PROCESSING" },
  { label: "Pending issuance", value: "PENDING_ISSUANCE" },
  { label: "Active", value: "ACTIVE" },
  { label: "Declined", value: "DECLINED" },
  { label: "Expired", value: "EXPIRED" },
  { label: "Cancelled", value: "CANCELLED" },
  { label: "Payment failed", value: "PAYMENT_FAILED" },
];

const statusStyles: Record<InsurancePolicyStatusDTO, string> = {
  PENDING_PAYMENT:
    "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  PAYMENT_PROCESSING:
    "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
  PENDING_ISSUANCE:
    "bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300",
  ACTIVE:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  DECLINED: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
  EXPIRED: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  CANCELLED:
    "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  PAYMENT_FAILED:
    "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
};

function formatLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatDate(value: string | null) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function formatMoney(value: number, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}

function StatusBadge({ status }: { status: InsurancePolicyStatusDTO }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[status]}`}
    >
      {formatLabel(status)}
    </span>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  description,
}: {
  label: string;
  value: number;
  icon: typeof ShieldCheck;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          {label}
        </p>
        <Icon className="h-5 w-5 text-slate-400" />
      </div>

      <p className="mt-3 text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
        {value.toLocaleString()}
      </p>

      <p className="mt-1 text-xs text-slate-400">{description}</p>
    </div>
  );
}

function PolicyCard({ policy }: { policy: InsurancePolicyDirectoryItemDTO }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
            {policy.policyNumber}
          </p>
          <p className="mt-1 truncate text-xs text-slate-500">
            {policy.customer.name}
          </p>
          <p className="truncate text-xs text-slate-400">
            {policy.customer.email}
          </p>
        </div>

        <StatusBadge status={policy.status} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
        <div>
          <p className="text-xs text-slate-500">Premium</p>
          <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
            {formatMoney(policy.premiumAmount, policy.currency)}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">Coverage</p>
          <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
            {formatMoney(policy.coverageAmount, policy.currency)}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">Product</p>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
            {policy.productName}
          </p>
          <p className="text-xs text-slate-400">
            {formatLabel(policy.productType)}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">Created</p>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
            {formatDate(policy.createdAt)}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800">
        <span>{policy.plan.name}</span>
        <span>
          {policy.claimSummary.totalClaims}{" "}
          {policy.claimSummary.totalClaims === 1 ? "claim" : "claims"}
        </span>
      </div>
    </article>
  );
}

export default function InsurancePoliciesClient({
  policies,
  stats,
}: InsurancePoliciesClientProps) {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<PolicyFilter>("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredPolicies = useMemo(() => {
    const query = search.trim().toLowerCase();

    return policies.filter((policy) => {
      const matchesStatus =
        activeFilter === "ALL" || policy.status === activeFilter;

      const matchesSearch =
        !query ||
        [
          policy.policyNumber,
          policy.customer.name,
          policy.customer.email,
          policy.plan.name,
          policy.productName,
          policy.providerPolicyReference ?? "",
        ].some((value) => value.toLowerCase().includes(query));

      return matchesStatus && matchesSearch;
    });
  }, [policies, search, activeFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPolicies.length / PAGE_SIZE),
  );

  const safePage = Math.min(currentPage, totalPages);

  const paginatedPolicies = filteredPolicies.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  function changeFilter(filter: PolicyFilter) {
    setActiveFilter(filter);
    setCurrentPage(1);
  }

  function changeSearch(value: string) {
    setSearch(value);
    setCurrentPage(1);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            Insurance policies
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Monitor issued policies, payment progress, and coverage.
          </p>
        </div>

        <Link
          href="/account/dashboard/admin/insurance"
          className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
        >
          Insurance overview
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total policies"
          value={stats.total}
          icon={FileText}
          description="All recorded policies"
        />

        <StatCard
          label="Active policies"
          value={stats.active}
          icon={ShieldCheck}
          description="Currently active coverage"
        />

        <StatCard
          label="Awaiting issuance"
          value={stats.pendingIssuance}
          icon={Clock3}
          description="Payment completed or processing workflow"
        />

        <StatCard
          label="Pending payments"
          value={stats.pendingPayment + stats.paymentProcessing}
          icon={Wallet}
          description="Awaiting payment completion"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

            <input
              type="search"
              value={search}
              onChange={(event) => changeSearch(event.target.value)}
              placeholder="Search policy, customer, email or plan..."
              className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <p className="text-sm text-slate-500">
            {filteredPolicies.length.toLocaleString()} matching{" "}
            {filteredPolicies.length === 1 ? "policy" : "policies"}
          </p>
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {filters.map((filter) => {
            const selected = activeFilter === filter.value;

            return (
              <button
                key={filter.value}
                type="button"
                onClick={() => changeFilter(filter.value)}
                className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  selected
                    ? "bg-sky-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
      </div>

      {filteredPolicies.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-950">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-900">
            <Search className="h-5 w-5 text-slate-400" />
          </div>

          <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
            No policies found
          </h2>

          <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            No insurance policies match your current search or status filter.
          </p>

          {(search || activeFilter !== "ALL") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                changeFilter("ALL");
              }}
              className="mt-4 text-sm font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:block dark:border-slate-800 dark:bg-slate-950">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                    <th className="px-5 py-4 font-semibold">Policy</th>
                    <th className="px-5 py-4 font-semibold">Customer</th>
                    <th className="px-5 py-4 font-semibold">Product</th>
                    <th className="px-5 py-4 font-semibold">Premium</th>
                    <th className="px-5 py-4 font-semibold">Coverage</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 font-semibold">Created</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paginatedPolicies.map((policy) => (
                    <tr
                      key={policy.id}
                      className="transition hover:bg-slate-50/70 dark:hover:bg-slate-900/40"
                    >
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {policy.policyNumber}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {policy.plan.name}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                          {policy.customer.name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {policy.customer.email}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm text-slate-800 dark:text-slate-200">
                          {policy.productName}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {formatLabel(policy.productType)}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm font-medium text-slate-800 dark:text-slate-200">
                        {formatMoney(policy.premiumAmount, policy.currency)}
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                          {formatMoney(policy.coverageAmount, policy.currency)}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {formatDate(policy.coverageStartsAt)} –{" "}
                          {formatDate(policy.coverageEndsAt)}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={policy.status} />
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-500">
                        {formatDate(policy.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid gap-3 md:hidden">
            {paginatedPolicies.map((policy) => (
              <PolicyCard key={policy.id} policy={policy} />
            ))}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              Showing {(safePage - 1) * PAGE_SIZE + 1}–{" "}
              {Math.min(safePage * PAGE_SIZE, filteredPolicies.length)} of{" "}
              {filteredPolicies.length}
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>

              <span className="px-2 text-sm tabular-nums text-slate-500">
                {safePage} / {totalPages}
              </span>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() =>
                  setCurrentPage((page) => Math.min(totalPages, page + 1))
                }
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </>
      )}

      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/40">
        <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
        <div>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Policy directory scope
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
            This directory currently displays the latest 100 policies.
          </p>
        </div>
      </div>
    </div>
  );
}
