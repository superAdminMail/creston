"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  CreditCard,
  ExternalLink,
  RefreshCw,
  Search,
  XCircle,
} from "lucide-react";

import type {
  InsurancePaymentDirectoryItemDTO,
  InsurancePaymentDirectoryStatsDTO,
  InsurancePaymentStatusDTO,
} from "@/lib/types/insurance/insurance-payment.dto";
import { AdminOperationsShell } from "../../../_components/AdminOperationsShell";

type InsurancePaymentsClientProps = {
  payments: InsurancePaymentDirectoryItemDTO[];
  stats: InsurancePaymentDirectoryStatsDTO;
};

type PaymentFilter = "ALL" | InsurancePaymentStatusDTO;

const PAGE_SIZE = 10;

const FILTERS: { label: string; value: PaymentFilter }[] = [
  { label: "All payments", value: "ALL" },
  { label: "Initiated", value: "INITIATED" },
  { label: "Pending review", value: "PENDING_REVIEW" },
  { label: "Processing", value: "PROCESSING" },
  { label: "Succeeded", value: "SUCCEEDED" },
  { label: "Failed", value: "FAILED" },
  { label: "Cancelled", value: "CANCELLED" },
  { label: "Refunded", value: "REFUNDED" },
  { label: "Partially refunded", value: "PARTIALLY_REFUNDED" },
];

const STATUS_STYLES: Record<InsurancePaymentStatusDTO, string> = {
  INITIATED:
    "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  PENDING_REVIEW:
    "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  PROCESSING: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400",
  SUCCEEDED:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  FAILED: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  CANCELLED:
    "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
  REFUNDED:
    "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400",
  PARTIALLY_REFUNDED:
    "bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400",
};

const STATUS_LABELS: Record<InsurancePaymentStatusDTO, string> = {
  INITIATED: "Initiated",
  PENDING_REVIEW: "Pending review",
  PROCESSING: "Processing",
  SUCCEEDED: "Succeeded",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
  PARTIALLY_REFUNDED: "Partially refunded",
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

function StatusBadge({ status }: { status: InsurancePaymentStatusDTO }) {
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
  icon: typeof CreditCard;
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

export function InsurancePaymentsClient({
  payments,
  stats,
}: InsurancePaymentsClientProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<PaymentFilter>("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredPayments = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return payments.filter((payment) => {
      const matchesFilter = filter === "ALL" || payment.status === filter;

      const searchableValues = [
        payment.reference,
        payment.providerReference,
        payment.paymentProvider,
        payment.policy.policyNumber,
        payment.policy.customer.name,
        payment.policy.customer.email,
        payment.policy.plan.name,
      ];

      const matchesSearch =
        !normalizedSearch ||
        searchableValues.some((value) =>
          value?.toLowerCase().includes(normalizedSearch),
        );

      return matchesFilter && matchesSearch;
    });
  }, [payments, search, filter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPayments.length / PAGE_SIZE),
  );

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedPayments = filteredPayments.slice(
    (safeCurrentPage - 1) * PAGE_SIZE,
    safeCurrentPage * PAGE_SIZE,
  );

  const handleSearch = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleFilter = (value: PaymentFilter) => {
    setFilter(value);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setFilter("ALL");
    setCurrentPage(1);
  };

  const getPaymentDetailsUrl = (paymentId: string) =>
    `/account/dashboard/admin/insurance/payments/${paymentId}`;

  return (
    <AdminOperationsShell
      title="Insurance payments"
      description="Monitor insurance premium payments, transaction references, and payment outcomes."
    >
      <div className="space-y-6">
        <Link
          href="/account/dashboard/admin/insurance"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to insurance
        </Link>

        {/* Payment statistics */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total payments"
            value={stats.total}
            icon={CreditCard}
            description="All recorded payment attempts"
          />

          <StatCard
            label="Successful"
            value={stats.succeeded}
            icon={CheckCircle2}
            description="Payments successfully completed"
          />

          <StatCard
            label="Awaiting action"
            value={stats.pendingReview + stats.processing}
            icon={Clock3}
            description="Pending review or processing"
          />

          <StatCard
            label="Failed"
            value={stats.failed}
            icon={XCircle}
            description="Payments that failed"
          />
        </div>

        {/* Payment directory */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Payment records
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Showing the latest {payments.length} recorded payments.
              </p>
            </div>

            <div className="relative w-full lg:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              <input
                type="search"
                value={search}
                onChange={(event) => handleSearch(event.target.value)}
                placeholder="Search reference, customer, policy..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Status filters */}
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

          {/* Empty state */}
          {filteredPayments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
                <CreditCard className="h-6 w-6" />
              </div>

              <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">
                No payments found
              </h3>

              <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                {payments.length === 0
                  ? "Insurance payment records will appear here when customers make payments."
                  : "Try changing your search or selecting another payment status."}
              </p>

              {(search || filter !== "ALL") && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="mt-3 hidden overflow-x-auto md:block">
                <table className="w-full min-w-[1050px] text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="px-3 py-3 font-semibold">Payment</th>
                      <th className="px-3 py-3 font-semibold">Customer</th>
                      <th className="px-3 py-3 font-semibold">Policy</th>
                      <th className="px-3 py-3 font-semibold">Amount</th>
                      <th className="px-3 py-3 font-semibold">Provider</th>
                      <th className="px-3 py-3 font-semibold">Status</th>
                      <th className="px-3 py-3 font-semibold">Date</th>
                      <th className="px-3 py-3 text-right font-semibold">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {paginatedPayments.map((payment) => (
                      <tr
                        key={payment.id}
                        className="transition hover:bg-slate-50/70 dark:hover:bg-slate-900/50"
                      >
                        <td className="px-3 py-4">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {payment.reference}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {payment.providerReference ??
                              "No provider reference"}
                          </p>
                        </td>

                        <td className="px-3 py-4">
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {payment.policy.customer.name}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {payment.policy.customer.email}
                          </p>
                        </td>

                        <td className="px-3 py-4">
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {payment.policy.policyNumber}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {payment.policy.plan.name}
                          </p>
                        </td>

                        <td className="px-3 py-4">
                          <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                            {formatMoney(payment.amount, payment.currency)}
                          </span>
                        </td>

                        <td className="px-3 py-4 text-sm text-slate-600 dark:text-slate-300">
                          {payment.paymentProvider ?? "—"}
                        </td>

                        <td className="px-3 py-4">
                          <StatusBadge status={payment.status} />
                        </td>

                        <td className="px-3 py-4 text-sm text-slate-600 dark:text-slate-300">
                          {formatDate(payment.createdAt)}
                        </td>

                        <td className="px-3 py-4 text-right">
                          <Link
                            href={getPaymentDetailsUrl(payment.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            View payment
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="mt-4 space-y-3 md:hidden">
                {paginatedPayments.map((payment) => (
                  <div
                    key={payment.id}
                    className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-all text-sm font-semibold text-slate-900 dark:text-white">
                          {payment.reference}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {payment.policy.policyNumber}
                        </p>
                      </div>

                      <StatusBadge status={payment.status} />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-slate-500">Customer</p>
                        <p className="mt-1 truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                          {payment.policy.customer.name}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Amount</p>
                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                          {formatMoney(payment.amount, payment.currency)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Provider</p>
                        <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                          {payment.paymentProvider ?? "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Date</p>
                        <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                          {formatDate(payment.createdAt)}
                        </p>
                      </div>
                    </div>

                    <Link
                      href={getPaymentDetailsUrl(payment.id)}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      View payment
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              <div className="mt-5 flex flex-col gap-3 border-t border-slate-200 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Showing{" "}
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {(safeCurrentPage - 1) * PAGE_SIZE + 1}
                  </span>{" "}
                  to{" "}
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {Math.min(
                      safeCurrentPage * PAGE_SIZE,
                      filteredPayments.length,
                    )}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {filteredPayments.length}
                  </span>{" "}
                  payments
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((page) => Math.max(1, page - 1))
                    }
                    disabled={safeCurrentPage === 1}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Previous
                  </button>

                  <span className="px-2 text-sm font-medium tabular-nums text-slate-600 dark:text-slate-400">
                    {safeCurrentPage} / {totalPages}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((page) => Math.min(totalPages, page + 1))
                    }
                    disabled={safeCurrentPage === totalPages}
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
