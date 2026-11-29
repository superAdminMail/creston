"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileText,
  Search,
  ShieldCheck,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import type {
  InsuranceClaimDirectoryItemDTO,
  InsuranceClaimDirectoryStatsDTO,
  InsuranceClaimStatusDTO,
} from "@/lib/types/insurance/insurance-claim.dto";
import { AdminOperationsShell } from "../../_components/AdminOperationsShell";

type InsuranceClaimsClientProps = {
  claims: InsuranceClaimDirectoryItemDTO[];
  stats: InsuranceClaimDirectoryStatsDTO;
};

type ClaimFilter = "ALL" | InsuranceClaimStatusDTO;

const PAGE_SIZE = 10;

const FILTERS: { label: string; value: ClaimFilter }[] = [
  { label: "All claims", value: "ALL" },
  { label: "Submitted", value: "SUBMITTED" },
  { label: "Under review", value: "UNDER_REVIEW" },
  {
    label: "Additional information",
    value: "ADDITIONAL_INFORMATION_REQUIRED",
  },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Settled", value: "SETTLED" },
  { label: "Withdrawn", value: "WITHDRAWN" },
];

const STATUS_LABELS: Record<InsuranceClaimStatusDTO, string> = {
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under review",
  ADDITIONAL_INFORMATION_REQUIRED: "Information required",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  SETTLED: "Settled",
  WITHDRAWN: "Withdrawn",
};

const STATUS_STYLES: Record<InsuranceClaimStatusDTO, string> = {
  SUBMITTED: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400",
  UNDER_REVIEW:
    "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  ADDITIONAL_INFORMATION_REQUIRED:
    "bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400",
  APPROVED:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  REJECTED: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  SETTLED:
    "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400",
  WITHDRAWN:
    "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
};

function formatMoney(amount: number | null, currency: string) {
  if (amount === null) return "—";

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
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function StatusBadge({ status }: { status: InsuranceClaimStatusDTO }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[status]}`}
    >
      {STATUS_LABELS[status]}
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
  icon: LucideIcon;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          {label}
        </p>

        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          <Icon className="h-4 w-4" />
        </div>
      </div>

      <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        {value.toLocaleString()}
      </p>

      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        {description}
      </p>
    </div>
  );
}

export function InsuranceClaimsClient({
  claims,
  stats,
}: InsuranceClaimsClientProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<ClaimFilter>("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredClaims = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return claims.filter((claim) => {
      const matchesFilter = filter === "ALL" || claim.status === filter;

      const searchableValues = [
        claim.claimReference,
        claim.policy.policyNumber,
        claim.policy.customer.name,
        claim.policy.customer.email,
        claim.policy.plan.name,
        claim.description,
        claim.decisionReason,
      ];

      const matchesSearch =
        !normalizedSearch ||
        searchableValues.some((value) =>
          value?.toLowerCase().includes(normalizedSearch),
        );

      return matchesFilter && matchesSearch;
    });
  }, [claims, search, filter]);

  const totalPages = Math.max(1, Math.ceil(filteredClaims.length / PAGE_SIZE));

  const paginatedClaims = filteredClaims.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  function handleSearch(value: string) {
    setSearch(value);
    setCurrentPage(1);
  }

  function handleFilter(value: ClaimFilter) {
    setFilter(value);
    setCurrentPage(1);
  }

  return (
    <AdminOperationsShell
      title="Insurance claims"
      description="Review submitted claims, monitor decisions, and track settlements."
    >
      <div className="space-y-6">
        <Link
          href="/account/dashboard/admin/insurance"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to insurance
        </Link>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total claims"
            value={stats.total}
            icon={FileText}
            description="All recorded insurance claims"
          />

          <StatCard
            label="Awaiting review"
            value={stats.submitted + stats.underReview}
            icon={Clock3}
            description="Submitted or under review"
          />

          <StatCard
            label="Approved"
            value={stats.approved}
            icon={CheckCircle2}
            description="Claims approved for settlement"
          />

          <StatCard
            label="Settled"
            value={stats.settled}
            icon={ShieldCheck}
            description="Claims with completed settlements"
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Claims directory
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Showing the latest {claims.length} recorded claims.
              </p>
            </div>

            <div className="relative w-full lg:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              <input
                type="search"
                value={search}
                onChange={(event) => handleSearch(event.target.value)}
                placeholder="Search claim, policy, customer..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
            {FILTERS.map((item) => {
              const active = filter === item.value;

              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => handleFilter(item.value)}
                  className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? "bg-sky-600 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {filteredClaims.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
                <FileText className="h-6 w-6" />
              </div>

              <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">
                No claims found
              </h3>

              <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                {claims.length === 0
                  ? "Insurance claims will appear here when clients submit them."
                  : "Try changing your search or selecting another claim status."}
              </p>

              {(search || filter !== "ALL") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setFilter("ALL");
                    setCurrentPage(1);
                  }}
                  className="mt-4 text-sm font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="mt-3 hidden overflow-x-auto md:block">
                <table className="w-full min-w-[1100px] text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="px-3 py-3 font-semibold">Claim</th>
                      <th className="px-3 py-3 font-semibold">Customer</th>
                      <th className="px-3 py-3 font-semibold">Policy</th>
                      <th className="px-3 py-3 font-semibold">Requested</th>
                      <th className="px-3 py-3 font-semibold">Approved</th>
                      <th className="px-3 py-3 font-semibold">Status</th>
                      <th className="px-3 py-3 font-semibold">Submitted</th>
                      <th className="px-3 py-3 text-right font-semibold">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {paginatedClaims.map((claim) => (
                      <tr
                        key={claim.id}
                        className="transition hover:bg-slate-50/70 dark:hover:bg-slate-900/50"
                      >
                        <td className="px-3 py-4">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {claim.claimReference}
                          </p>
                          <p className="mt-1 max-w-[180px] truncate text-xs text-slate-500">
                            {claim.description}
                          </p>
                        </td>

                        <td className="px-3 py-4">
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {claim.policy.customer.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {claim.policy.customer.email}
                          </p>
                        </td>

                        <td className="px-3 py-4">
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {claim.policy.policyNumber}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {claim.policy.plan.name}
                          </p>
                        </td>

                        <td className="px-3 py-4 text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                          {formatMoney(claim.requestedAmount, claim.currency)}
                        </td>

                        <td className="px-3 py-4 text-sm font-medium tabular-nums text-slate-700 dark:text-slate-300">
                          {formatMoney(claim.approvedAmount, claim.currency)}
                        </td>

                        <td className="px-3 py-4">
                          <StatusBadge status={claim.status} />
                        </td>

                        <td className="px-3 py-4 text-sm text-slate-600 dark:text-slate-300">
                          {formatDate(claim.submittedAt)}
                        </td>

                        <td className="px-3 py-4 text-right">
                          <Link
                            href={`/account/dashboard/admin/insurance/claims/${claim.id}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            Review claim
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 space-y-3 md:hidden">
                {paginatedClaims.map((claim) => (
                  <div
                    key={claim.id}
                    className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-all text-sm font-semibold text-slate-900 dark:text-white">
                          {claim.claimReference}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {claim.policy.policyNumber}
                        </p>
                      </div>

                      <StatusBadge status={claim.status} />
                    </div>

                    <p className="mt-3 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
                      {claim.description}
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-slate-500">Customer</p>
                        <p className="mt-1 truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                          {claim.policy.customer.name}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Requested amount
                        </p>
                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                          {formatMoney(claim.requestedAmount, claim.currency)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Approved amount
                        </p>
                        <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">
                          {formatMoney(claim.approvedAmount, claim.currency)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Submitted</p>
                        <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                          {formatDate(claim.submittedAt)}
                        </p>
                      </div>
                    </div>

                    <Link
                      href={`/account/dashboard/admin/insurance/claims/${claim.id}`}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Review claim
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex flex-col gap-3 border-t border-slate-200 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Showing{" "}
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {(currentPage - 1) * PAGE_SIZE + 1}
                  </span>{" "}
                  to{" "}
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {Math.min(currentPage * PAGE_SIZE, filteredClaims.length)}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {filteredClaims.length}
                  </span>{" "}
                  claims
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((page) => Math.max(1, page - 1))
                    }
                    disabled={currentPage === 1}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Previous
                  </button>

                  <span className="px-2 text-sm font-medium tabular-nums text-slate-600 dark:text-slate-400">
                    {currentPage} / {totalPages}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((page) => Math.min(totalPages, page + 1))
                    }
                    disabled={currentPage === totalPages}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Next
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </AdminOperationsShell>
  );
}
