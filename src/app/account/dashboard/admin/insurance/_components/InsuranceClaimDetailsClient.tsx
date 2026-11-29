"use client";

import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ExternalLink,
  FileText,
  ShieldCheck,
  UserRound,
  Wallet,
  XCircle,
} from "lucide-react";
import type { ComponentType, ReactNode } from "react";

import type { InsuranceClaimDetailsDTO } from "@/lib/types/insurance/insurance-claim-details.dto";
import { AdminOperationsShell } from "../../_components/AdminOperationsShell";

import { InsuranceClaimReviewControl } from "./InsuranceClaimReviewControl";
import { InsuranceClaimSettlementControl } from "./InsuranceClaimSettlementControl";

type InsuranceClaimDetailsClientProps = {
  claim: InsuranceClaimDetailsDTO;
};

const STATUS_LABELS = {
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under review",
  ADDITIONAL_INFORMATION_REQUIRED: "Additional information required",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  SETTLED: "Settled",
  WITHDRAWN: "Withdrawn",
} as const;

const STATUS_STYLES = {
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
} as const;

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

function StatusBadge({
  status,
}: {
  status: InsuranceClaimDetailsDTO["status"];
}) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${STATUS_STYLES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

function SectionCard({
  title,
  description,
  icon: Icon,
  children,
}: {
  title: string;
  description?: string;
  icon: ComponentType<{ className?: string }>;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-start gap-3 border-b border-slate-100 p-5 dark:border-slate-800">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          <Icon className="h-5 w-5" />
        </div>

        <div>
          <h2 className="font-semibold text-slate-900 dark:text-white">
            {title}
          </h2>

          {description && (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {description}
            </p>
          )}
        </div>
      </div>

      <div className="p-5">{children}</div>
    </section>
  );
}

function DetailItem({
  label,
  value,
  breakAll = false,
}: {
  label: string;
  value: ReactNode;
  breakAll?: boolean;
}) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <div
        className={`mt-1.5 text-sm font-medium text-slate-800 dark:text-slate-200 ${
          breakAll ? "break-all" : ""
        }`}
      >
        {value}
      </div>
    </div>
  );
}

function FinancialCard({
  label,
  amount,
  currency,
  description,
}: {
  label: string;
  amount: number | null;
  currency: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
      <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>

      <p className="mt-2 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
        {formatMoney(amount, currency)}
      </p>

      <p className="mt-1 text-xs text-slate-400">{description}</p>
    </div>
  );
}

export function InsuranceClaimDetailsClient({
  claim,
}: InsuranceClaimDetailsClientProps) {
  const isResolved =
    claim.status === "APPROVED" ||
    claim.status === "REJECTED" ||
    claim.status === "SETTLED" ||
    claim.status === "WITHDRAWN";

  const hasSettlement =
    claim.status === "SETTLED" ||
    claim.settlementReference !== null ||
    claim.settledAmount !== null ||
    claim.settledAt !== null;

  return (
    <AdminOperationsShell
      title={`Claim ${claim.claimReference}`}
      description="Review the insurance claim, associated policy, customer information, and financial decisions."
    >
      <div className="space-y-6">
        <Link
          href="/account/dashboard/admin/insurance/claims"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to claims
        </Link>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
                <FileText className="h-6 w-6" />
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Insurance claim
                </p>

                <h2 className="mt-1 break-all text-xl font-bold text-slate-900 dark:text-white">
                  {claim.claimReference}
                </h2>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Submitted {formatDate(claim.submittedAt)}
                </p>
              </div>
            </div>

            <StatusBadge status={claim.status} />
          </div>

          <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800">
            <DetailItem
              label="Submitted"
              value={formatDate(claim.submittedAt)}
            />

            <DetailItem
              label="Last reviewed"
              value={formatDate(claim.reviewedAt)}
            />

            <DetailItem label="Resolved" value={formatDate(claim.resolvedAt)} />

            <DetailItem label="Settled" value={formatDate(claim.settledAt)} />
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <FinancialCard
            label="Requested amount"
            amount={claim.requestedAmount}
            currency={claim.currency}
            description="Amount requested by the claimant"
          />

          <FinancialCard
            label="Approved amount"
            amount={claim.approvedAmount}
            currency={claim.currency}
            description="Amount approved for payment"
          />

          <FinancialCard
            label="Settled amount"
            amount={claim.settledAmount}
            currency={claim.currency}
            description="Amount actually settled"
          />
        </div>

        {hasSettlement && (
          <SectionCard
            title="Settlement record"
            description="Verified external payment information recorded for this claim."
            icon={Wallet}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <DetailItem
                label="Settlement status"
                value={<StatusBadge status={claim.status} />}
              />

              <DetailItem
                label="Settlement reference"
                value={claim.settlementReference ?? "Not recorded"}
                breakAll
              />

              <DetailItem
                label="Settlement amount"
                value={formatMoney(claim.settledAmount, claim.currency)}
              />

              <DetailItem
                label="Settlement date"
                value={formatDate(claim.settledAt)}
              />
            </div>
          </SectionCard>
        )}

        <SectionCard
          title="Claim information"
          description="The details and reason provided for this claim."
          icon={FileText}
        >
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Description
              </p>

              <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700 dark:text-slate-300">
                {claim.description}
              </p>
            </div>

            {claim.decisionReason && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Decision reason
                </p>

                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-300">
                  {claim.decisionReason}
                </p>
              </div>
            )}
          </div>
        </SectionCard>

        <SectionCard
          title="Claimant information"
          description="Customer associated with this insurance claim."
          icon={UserRound}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <DetailItem label="Full name" value={claim.customer.name} />

            <DetailItem
              label="Email address"
              value={claim.customer.email}
              breakAll
            />

            <DetailItem
              label="Investor profile ID"
              value={claim.customer.investorProfileId}
              breakAll
            />
          </div>
        </SectionCard>

        <InsuranceClaimReviewControl claim={claim} />
        <InsuranceClaimSettlementControl claim={claim} />

        <SectionCard
          title="Insured policy"
          description="The insurance policy under which this claim was submitted."
          icon={ShieldCheck}
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="grid flex-1 gap-5 sm:grid-cols-2">
              <DetailItem
                label="Policy number"
                value={claim.policy.policyNumber}
              />

              <DetailItem
                label="Policy status"
                value={claim.policy.status.replaceAll("_", " ")}
              />

              <DetailItem label="Insurance plan" value={claim.plan.name} />

              <DetailItem
                label="Insurance provider"
                value={claim.plan.provider ?? "Not specified"}
              />

              <DetailItem
                label="Policy premium"
                value={formatMoney(
                  claim.policy.premiumAmount,
                  claim.policy.currency,
                )}
              />

              <DetailItem
                label="Coverage amount"
                value={formatMoney(
                  claim.policy.coverageAmount,
                  claim.policy.currency,
                )}
              />
            </div>

            <Link
              href={`/account/dashboard/admin/insurance/policies/${claim.policy.id}`}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              View policy
              <ExternalLink className="h-4 w-4" />
            </Link>
          </div>

          {claim.plan.description && (
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Plan description
              </p>

              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
                {claim.plan.description}
              </p>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Claim timeline"
          description="Recorded milestones in the claim lifecycle."
          icon={CalendarDays}
        >
          <div className="space-y-5">
            <div className="flex gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
                <FileText className="h-4 w-4" />
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Claim submitted
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {formatDate(claim.submittedAt)}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
                <Clock3 className="h-4 w-4" />
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Claim reviewed
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {formatDate(claim.reviewedAt)}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Claim resolved
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {formatDate(claim.resolvedAt)}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400">
                <Wallet className="h-4 w-4" />
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Settlement completed
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {formatDate(claim.settledAt)}
                </p>
                {claim.settlementReference && (
                  <p className="mt-1 break-all text-xs text-slate-400">
                    Reference: {claim.settlementReference}
                  </p>
                )}
              </div>
            </div>
          </div>
        </SectionCard>

        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex items-center gap-2">
            {isResolved ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            ) : (
              <XCircle className="h-4 w-4 text-slate-400" />
            )}

            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              {isResolved
                ? "This claim has reached a final status."
                : "This claim is still in progress."}
            </p>
          </div>

          <div className="mt-4 grid gap-3 text-xs text-slate-500 sm:grid-cols-2">
            <p>Record created: {formatDate(claim.createdAt)}</p>

            <p>Last updated: {formatDate(claim.updatedAt)}</p>
          </div>
        </section>
      </div>
    </AdminOperationsShell>
  );
}
