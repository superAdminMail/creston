"use client";

import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  FileText,
  ShieldCheck,
  UserRound,
  Wallet,
  AlertCircle,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import type { InsurancePolicyDetailsDTO } from "@/lib/types/insurance/insurance-policy-details.dto";
import { AdminOperationsShell } from "../../_components/AdminOperationsShell";

import { InsurancePolicyIssuanceControl } from "./InsurancePolicyIssuanceControl";
import InsurancePolicyStatusControl from "./InsurancePolicyStatusControl";

type Props = {
  policy: InsurancePolicyDetailsDTO;
};

const statusStyles: Record<string, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  PENDING_PAYMENT: "bg-amber-50 text-amber-700 ring-amber-200",
  PAYMENT_PROCESSING: "bg-blue-50 text-blue-700 ring-blue-200",
  PENDING_ISSUANCE: "bg-violet-50 text-violet-700 ring-violet-200",
  DECLINED: "bg-red-50 text-red-700 ring-red-200",
  EXPIRED: "bg-slate-100 text-slate-600 ring-slate-200",
  CANCELLED: "bg-slate-100 text-slate-600 ring-slate-200",
  PAYMENT_FAILED: "bg-red-50 text-red-700 ring-red-200",
};

function formatLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatDate(value: string | null) {
  if (!value) return "Not recorded";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not recorded";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
        statusStyles[status] ?? "bg-slate-100 text-slate-600 ring-slate-200"
      }`}
    >
      {formatLabel(status)}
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
  icon: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="mb-5 flex items-start gap-3">
        <div className="rounded-xl bg-sky-50 p-2 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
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

      {children}
    </section>
  );
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
        {value}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  description,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  description?: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>

        <Icon className="h-5 w-5 text-sky-600 dark:text-sky-400" />
      </div>

      <p className="mt-3 text-xl font-bold text-slate-900 dark:text-white">
        {value}
      </p>

      {description && (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {description}
        </p>
      )}
    </div>
  );
}

export default function InsurancePolicyDetailsClient({ policy }: Props) {
  const successfulPayment = policy.payments.find(
    (payment) => payment.status === "SUCCEEDED",
  );

  return (
    <AdminOperationsShell
      title={`Policy ${policy.policyNumber}`}
      description="Review policy information, coverage, payments, and claims."
    >
      <div className="mb-6">
        <Link
          href="/account/dashboard/admin/insurance/policies"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to policies
        </Link>
      </div>

      <div className="space-y-6">
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                {policy.policyNumber}
              </h1>

              <StatusBadge status={policy.status} />
            </div>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Purchased {formatDate(policy.coverage.purchasedAt)}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="rounded-lg bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700 dark:bg-sky-500/10 dark:text-sky-400">
              {formatLabel(policy.product.type)}
            </span>

            <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {policy.plan.name}
            </span>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Premium"
            value={formatMoney(
              policy.financials.premiumAmount,
              policy.financials.currency,
            )}
            icon={Wallet}
            description="Insurance premium"
          />

          <StatCard
            label="Coverage amount"
            value={formatMoney(
              policy.financials.coverageAmount,
              policy.financials.currency,
            )}
            icon={ShieldCheck}
            description="Insured amount"
          />

          <StatCard
            label="Completed payment"
            value={
              successfulPayment
                ? formatMoney(
                    successfulPayment.amount,
                    successfulPayment.currency,
                  )
                : "Not completed"
            }
            icon={CircleDollarSign}
            description={
              successfulPayment ? "Payment confirmed" : "No completed payment"
            }
          />

          <StatCard
            label="Claims"
            value={String(policy.claims.length)}
            icon={FileText}
            description="Recorded claims"
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <SectionCard
            title="Customer information"
            description="The investor who owns this insurance policy."
            icon={UserRound}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <DetailItem label="Full name" value={policy.customer.name} />

              <DetailItem label="Email address" value={policy.customer.email} />

              <DetailItem
                label="Investor profile"
                value={
                  <span className="break-all font-mono text-xs">
                    {policy.customer.investorProfileId}
                  </span>
                }
              />
            </div>
          </SectionCard>

          <SectionCard
            title="Insured product"
            description="The investment or savings account protected by this policy."
            icon={ShieldCheck}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <DetailItem
                label="Product type"
                value={formatLabel(policy.product.type)}
              />

              <DetailItem label="Product name" value={policy.product.name} />

              <DetailItem
                label="Product status"
                value={<StatusBadge status={policy.product.status} />}
              />

              <DetailItem
                label="Product ID"
                value={
                  <span className="break-all font-mono text-xs">
                    {policy.product.id}
                  </span>
                }
              />
            </div>
          </SectionCard>

          <SectionCard
            title="Insurance plan"
            description="The insurance plan associated with this policy."
            icon={FileText}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <DetailItem label="Plan name" value={policy.plan.name} />

              <DetailItem
                label="Provider"
                value={policy.plan.provider ?? "Not assigned"}
              />

              <DetailItem
                label="Plan ID"
                value={
                  <span className="break-all font-mono text-xs">
                    {policy.plan.id}
                  </span>
                }
              />

              <DetailItem
                label="Description"
                value={policy.plan.description ?? "No description"}
              />
            </div>
          </SectionCard>

          <SectionCard
            title="Coverage information"
            description="Policy validity and issuance information."
            icon={CalendarDays}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <DetailItem
                label="Coverage start"
                value={formatDate(policy.coverage.startsAt)}
              />

              <DetailItem
                label="Coverage end"
                value={formatDate(policy.coverage.endsAt)}
              />

              <DetailItem
                label="Purchased at"
                value={formatDate(policy.coverage.purchasedAt)}
              />

              <DetailItem
                label="Issued at"
                value={formatDate(policy.coverage.issuedAt)}
              />

              <DetailItem
                label="Provider policy reference"
                value={policy.providerPolicyReference ?? "Not recorded"}
              />

              <DetailItem
                label="Cancelled at"
                value={formatDate(policy.coverage.cancelledAt)}
              />

              <DetailItem
                label="Expired at"
                value={formatDate(policy.coverage.expiredAt)}
              />
            </div>
          </SectionCard>
        </div>

        <div className="space-y-6">
          <InsurancePolicyStatusControl
            policyId={policy.id}
            currentStatus={policy.status}
          />

          <InsurancePolicyIssuanceControl
            policyId={policy.id}
            status={policy.status}
          />
        </div>

        <SectionCard
          title="Payment history"
          description="Payment activity associated with this purchase."
          icon={Wallet}
        >
          {policy.payments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center dark:border-slate-800">
              <Clock3 className="mx-auto h-8 w-8 text-slate-400" />

              <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                No payment records
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Payment activity will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800">
                    <th className="pb-3 pr-4">Reference</th>
                    <th className="pb-3 pr-4">Amount</th>
                    <th className="pb-3 pr-4">Provider</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 pr-4">Paid at</th>
                  </tr>
                </thead>

                <tbody>
                  {policy.payments.map((payment) => (
                    <tr
                      key={payment.id}
                      className="border-b border-slate-100 last:border-0 dark:border-slate-800"
                    >
                      <td className="py-4 pr-4 font-mono text-xs">
                        {payment.reference}
                      </td>

                      <td className="py-4 pr-4 font-semibold text-slate-800 dark:text-slate-200">
                        {formatMoney(payment.amount, payment.currency)}
                      </td>

                      <td className="py-4 pr-4 text-slate-600 dark:text-slate-300">
                        {payment.paymentProvider ?? "Not recorded"}
                      </td>

                      <td className="py-4 pr-4">
                        <StatusBadge status={payment.status} />
                      </td>

                      <td className="py-4 pr-4 text-slate-500">
                        {formatDate(payment.paidAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Claims"
          description="Claims submitted against this insurance policy."
          icon={AlertCircle}
        >
          {policy.claims.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center dark:border-slate-800">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />

              <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                No claims recorded
              </p>

              <p className="mt-1 text-xs text-slate-500">
                There are currently no claims associated with this policy.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {policy.claims.map((claim) => (
                <div
                  key={claim.id}
                  className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {claim.claimReference}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Submitted {formatDate(claim.submittedAt)}
                      </p>
                    </div>

                    <StatusBadge status={claim.status} />
                  </div>

                  <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-600 dark:text-slate-300">
                    {claim.description}
                  </p>

                  <div className="mt-4 grid gap-4 sm:grid-cols-3">
                    <DetailItem
                      label="Requested"
                      value={
                        claim.requestedAmount === null
                          ? "Not specified"
                          : formatMoney(claim.requestedAmount, claim.currency)
                      }
                    />

                    <DetailItem
                      label="Approved"
                      value={
                        claim.approvedAmount === null
                          ? "Not specified"
                          : formatMoney(claim.approvedAmount, claim.currency)
                      }
                    />

                    <DetailItem
                      label="Settled"
                      value={
                        claim.settledAmount === null
                          ? "Not settled"
                          : formatMoney(claim.settledAmount, claim.currency)
                      }
                    />
                  </div>

                  {claim.decisionReason && (
                    <div className="mt-4 rounded-lg bg-slate-50 p-3 dark:bg-slate-900">
                      <p className="text-xs font-semibold text-slate-500">
                        Decision notes
                      </p>

                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                        {claim.decisionReason}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <div className="grid gap-6 xl:grid-cols-2">
          <SectionCard
            title="Accepted terms"
            description="The terms version accepted when the policy was purchased."
            icon={FileText}
          >
            <div className="space-y-4">
              <DetailItem
                label="Accepted version"
                value={policy.terms.acceptedVersion ?? "Not recorded"}
              />

              <DetailItem
                label="Accepted at"
                value={formatDate(policy.terms.acceptedAt)}
              />

              <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                {JSON.stringify(policy.terms.snapshot, null, 2)}
              </pre>
            </div>
          </SectionCard>
        </div>

        <div className="flex flex-wrap justify-between gap-3 border-t border-slate-200 pt-5 text-xs text-slate-400 dark:border-slate-800">
          <span>
            Policy ID: <span className="font-mono">{policy.id}</span>
          </span>

          <span>Last updated: {formatDate(policy.updatedAt)}</span>
        </div>
      </div>
    </AdminOperationsShell>
  );
}
