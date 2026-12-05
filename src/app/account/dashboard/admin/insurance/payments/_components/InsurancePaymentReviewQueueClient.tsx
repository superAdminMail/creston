"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  FileCheck2,
  FileText,
  Search,
  XCircle,
} from "lucide-react";

import type {
  InsurancePaymentReviewQueueItem,
  InsurancePaymentReviewQueueStatus,
} from "@/lib/types/insurance/insurance-payment-review-queue.dto";
import { AdminOperationsShell } from "../../../_components/AdminOperationsShell";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

type Props = {
  payments: InsurancePaymentReviewQueueItem[];
};

type StatusFilter = "ALL" | InsurancePaymentReviewQueueStatus;

const PAGE_SIZE = 10;

const FILTERS: { label: string; value: StatusFilter }[] = [
  { label: "All submissions", value: "ALL" },
  { label: "Pending review", value: "PENDING_REVIEW" },
  { label: "Confirmed", value: "SUCCEEDED" },
  { label: "Rejected", value: "FAILED" },
  { label: "Processing", value: "PROCESSING" },
  { label: "Initiated", value: "INITIATED" },
  { label: "Cancelled", value: "CANCELLED" },
  { label: "Refunded", value: "REFUNDED" },
  { label: "Partially refunded", value: "PARTIALLY_REFUNDED" },
];

const STATUS_STYLES: Record<InsurancePaymentReviewQueueStatus, string> = {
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

const STATUS_LABELS: Record<InsurancePaymentReviewQueueStatus, string> = {
  INITIATED: "Initiated",
  PENDING_REVIEW: "Pending review",
  PROCESSING: "Processing",
  SUCCEEDED: "Confirmed",
  FAILED: "Rejected",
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

function formatDate(value: string) {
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

function StatusBadge({
  status,
}: {
  status: InsurancePaymentReviewQueueStatus;
}) {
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
  description,
  icon: Icon,
}: {
  label: string;
  value: number;
  description: string;
  icon: typeof FileCheck2;
}) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>

        <div className="flex size-9 items-center justify-center rounded-xl bg-muted/20 text-muted-foreground">
          <Icon className="size-4" />
        </div>
      </div>

      <p className="mt-3 text-2xl font-bold tracking-tight tabular-nums">
        {value.toLocaleString()}
      </p>

      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

export default function InsurancePaymentReviewQueueClient({ payments }: Props) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("PENDING_REVIEW");
  const [currentPage, setCurrentPage] = useState(1);

  const stats = useMemo(
    () => ({
      total: payments.length,
      pending: payments.filter((payment) => payment.status === "PENDING_REVIEW")
        .length,
      confirmed: payments.filter((payment) => payment.status === "SUCCEEDED")
        .length,
      rejected: payments.filter((payment) => payment.status === "FAILED")
        .length,
    }),
    [payments],
  );

  const filteredPayments = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return payments.filter((payment) => {
      const matchesStatus = filter === "ALL" || payment.status === filter;

      const searchableValues = [
        payment.reference,
        payment.providerReference,
        payment.transferReference,
        payment.depositorName,
        payment.depositorAccountName,
        payment.customer.name,
        payment.customer.email,
        payment.policy.policyNumber,
        payment.policy.planName,
        payment.receiptFileName,
      ];

      const matchesSearch =
        !normalizedSearch ||
        searchableValues.some((value) =>
          value?.toLowerCase().includes(normalizedSearch),
        );

      return matchesStatus && matchesSearch;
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

  const handleFilter = (value: StatusFilter) => {
    setFilter(value);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setFilter("ALL");
    setCurrentPage(1);
  };

  const getReviewUrl = (paymentId: string) =>
    `/account/dashboard/admin/insurance/payments/review/${paymentId}`;

  return (
    <AdminOperationsShell
      title="Payment proof review"
      description="Review submitted insurance premium payment evidence and track verification outcomes."
    >
      <div className="space-y-6">
        <Link
          href="/account/dashboard/admin/insurance"
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-medium transition hover:bg-muted"
        >
          <ArrowLeft className="size-4" />
          Back to insurance
        </Link>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total submissions"
            value={stats.total}
            description="All submitted payment proofs"
            icon={FileText}
          />

          <StatCard
            label="Awaiting review"
            value={stats.pending}
            description="Require administrator verification"
            icon={Clock3}
          />

          <StatCard
            label="Confirmed"
            value={stats.confirmed}
            description="Payment proofs successfully verified"
            icon={CheckCircle2}
          />

          <StatCard
            label="Rejected"
            value={stats.rejected}
            description="Payment proofs not accepted"
            icon={XCircle}
          />
        </section>

        <section className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-semibold tracking-tight">
                Submitted payment proofs
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                {filteredPayments.length.toLocaleString()} of{" "}
                {payments.length.toLocaleString()} submissions
              </p>
            </div>

            <div className="relative w-full lg:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <input
                type="search"
                value={search}
                onChange={(event) => handleSearch(event.target.value)}
                placeholder="Search reference, client, policy..."
                className="h-11 w-full rounded-xl border border-input bg-background pl-10 pr-4 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/10"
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
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-muted text-muted-foreground hover:bg-background"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {filteredPayments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-muted/20 text-muted-foreground">
                <FileCheck2 className="size-6" />
              </div>

              <h3 className="mt-4 font-semibold">
                {payments.length === 0
                  ? "No payment proofs submitted"
                  : "No matching submissions"}
              </h3>

              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                {payments.length === 0
                  ? "Submitted insurance payment evidence will appear here."
                  : "Try another status filter or adjust your search."}
              </p>

              {(search || filter !== "ALL") && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 text-sm font-semibold text-primary hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="mt-3 hidden overflow-x-auto md:block">
                <table className="w-full min-w-[1050px] text-left">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-3 py-3 font-semibold">Submission</th>
                      <th className="px-3 py-3 font-semibold">Client</th>
                      <th className="px-3 py-3 font-semibold">Policy</th>
                      <th className="px-3 py-3 font-semibold">Amount</th>
                      <th className="px-3 py-3 font-semibold">Evidence</th>
                      <th className="px-3 py-3 font-semibold">Status</th>
                      <th className="px-3 py-3 font-semibold">Submitted</th>
                      <th className="px-3 py-3 text-right font-semibold">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-border/70">
                    {paginatedPayments.map((payment) => (
                      <tr
                        key={payment.id}
                        className="transition hover:bg-muted/30"
                      >
                        <td className="px-3 py-4">
                          <p className="font-semibold">{payment.reference}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {payment.transferReference ??
                              payment.providerReference ??
                              "No transfer reference"}
                          </p>
                        </td>

                        <td className="px-3 py-4">
                          <p className="text-sm font-medium">
                            {payment.customer.name}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {payment.customer.email}
                          </p>
                        </td>

                        <td className="px-3 py-4">
                          <p className="text-sm font-medium">
                            {payment.policy.policyNumber}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {payment.policy.planName}
                          </p>
                        </td>

                        <td className="px-3 py-4">
                          <span className="text-sm font-semibold tabular-nums">
                            {formatMoney(payment.amount, payment.currency)}
                          </span>
                        </td>

                        <td className="px-3 py-4">
                          {payment.receiptFileName ? (
                            <span className="inline-flex max-w-[180px] items-center gap-1.5 truncate text-xs text-muted-foreground">
                              <FileText className="size-3.5 shrink-0" />
                              {payment.receiptFileName}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              No receipt attached
                            </span>
                          )}
                        </td>

                        <td className="px-3 py-4">
                          <StatusBadge status={payment.status} />
                        </td>

                        <td className="px-3 py-4 text-sm text-muted-foreground">
                          {formatDate(payment.submittedAt)}
                        </td>

                        <td className="px-3 py-4 text-right">
                          <Link
                            href={getReviewUrl(payment.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold transition hover:bg-muted/20"
                          >
                            Review
                            <ArrowUpRight className="size-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 space-y-3 md:hidden">
                {paginatedPayments.map((payment) => (
                  <Card key={payment.id} className="overflow-hidden">
                    <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 p-4 pb-3">
                      <div className="min-w-0 space-y-1">
                        <p className="break-all text-sm font-semibold">
                          {payment.reference}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {payment.customer.name}
                        </p>
                      </div>

                      <StatusBadge status={payment.status} />
                    </CardHeader>

                    <CardContent className="space-y-4 p-4 pt-0">
                      <div className="grid grid-cols-2 gap-x-4 gap-y-4 border-t pt-4">
                        <div className="min-w-0">
                          <p className="text-xs text-muted-foreground">
                            Amount
                          </p>
                          <p className="mt-1 text-sm font-semibold tabular-nums">
                            {formatMoney(payment.amount, payment.currency)}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs text-muted-foreground">
                            Policy
                          </p>
                          <p className="mt-1 break-all text-sm font-medium">
                            {payment.policy.policyNumber}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs text-muted-foreground">
                            Submitted
                          </p>
                          <p className="mt-1 text-sm">
                            {formatDate(payment.submittedAt)}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs text-muted-foreground">
                            Receipt
                          </p>
                          <p className="mt-1 truncate text-sm">
                            {payment.receiptFileName ?? "Not attached"}
                          </p>
                        </div>
                      </div>

                      <Link
                        href={getReviewUrl(payment.id)}
                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-border bg-muted/10 text-sm font-semibold transition-colors hover:bg-muted/20"
                      >
                        Open submission
                        <ArrowUpRight className="size-4" />
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="mt-5 flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">
                  Showing {(safeCurrentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(
                    safeCurrentPage * PAGE_SIZE,
                    filteredPayments.length,
                  )}{" "}
                  of {filteredPayments.length.toLocaleString()} submissions
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((page) => Math.max(1, page - 1))
                    }
                    disabled={safeCurrentPage === 1}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold transition hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
                  >
                    <ArrowLeft className="size-3.5" />
                    Prev
                  </button>

                  <span className="min-w-16 text-center text-xs font-medium tabular-nums text-muted-foreground">
                    {safeCurrentPage} / {totalPages}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((page) => Math.min(totalPages, page + 1))
                    }
                    disabled={safeCurrentPage === totalPages}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold transition hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
                  >
                    Next
                    <ArrowRight className="size-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </AdminOperationsShell>
  );
}
