"use client";

import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Pencil,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { InsurancePlanDTO } from "@/lib/types/insurance/insurance-plan.dto";
import InsurancePlanStatusControl from "../../_components/InsurancePlanStatusControl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import DeleteInsurancePlanDialog from "./DeleteInsurancePlanDialog";

type InsurancePlanDetailsClientProps = {
  plan: InsurancePlanDTO;
};

const statusStyles: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  ACTIVE: "bg-emerald-100 text-emerald-700",
  INACTIVE: "bg-amber-100 text-amber-700",
  ARCHIVED: "bg-rose-100 text-rose-700",
  PENDING_PAYMENT: "bg-amber-100 text-amber-700",
  PAYMENT_PROCESSING: "bg-blue-100 text-blue-700",
  PENDING_ISSUANCE: "bg-violet-100 text-violet-700",
  DECLINED: "bg-rose-100 text-rose-700",
  EXPIRED: "bg-slate-100 text-slate-600",
  CANCELLED: "bg-slate-100 text-slate-600",
  PAYMENT_FAILED: "bg-rose-100 text-rose-700",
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

function formatMoney(value: number | null, currency: string) {
  if (value === null) return "—";

  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
        statusStyles[status] ?? "bg-slate-100 text-slate-700"
      }`}
    >
      {formatLabel(status)}
    </span>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="mb-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {description}
          </p>
        )}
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
    <div className="space-y-1">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
        {value}
      </div>
    </div>
  );
}

export default function InsurancePlanDetailsClient({
  plan,
}: InsurancePlanDetailsClientProps) {
  const premium = plan.premium;
  const eligibility = plan.eligibility;
  const coverage = plan.coverage;

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/account/dashboard/admin/insurance/plans"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to insurance plans
        </Link>
      </div>

      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-start dark:border-slate-800 dark:bg-slate-950">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <StatusBadge status={plan.status} />
            <span className="text-xs text-slate-400">{plan.slug}</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            {plan.name}
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
            {plan.description ||
              "No description has been provided for this plan."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/account/dashboard/admin/insurance/plans"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            Close
          </Link>

          <Link
            href={`/account/dashboard/admin/insurance/plans/${plan.id}/edit`}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            <Pencil className="size-4" />
            Update Plan
          </Link>

          <Button
            variant="destructive"
            className="rounded-xl"
            onClick={() => setDeleteDialogOpen(true)}
          >
            <Trash2 className="size-4" />
            {plan.status === "ACTIVE" ? "Deactivate Plan" : "Delete Plan"}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Total policies
            </p>
            <Users className="h-5 w-5 text-slate-400" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-950 dark:text-white">
            {plan.statistics.totalPolicies.toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Active policies
            </p>
            <ShieldCheck className="h-5 w-5 text-emerald-500" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-950 dark:text-white">
            {plan.statistics.activePolicies.toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Premium model
            </p>
            <FileText className="h-5 w-5 text-slate-400" />
          </div>
          <p className="mt-3 text-lg font-bold text-slate-950 dark:text-white">
            {formatLabel(premium.calculation)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Coverage duration
            </p>
            <CalendarDays className="h-5 w-5 text-slate-400" />
          </div>
          <p className="mt-3 text-lg font-bold text-slate-950 dark:text-white">
            {coverage.duration === "MATCH_PRODUCT_DURATION"
              ? "Product duration"
              : `${coverage.durationDays ?? "—"} days`}
          </p>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Section
          title="Plan configuration"
          description="Core information and insurance provider details."
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <DetailItem label="Plan name" value={plan.name} />
            <DetailItem label="Plan slug" value={plan.slug} />
            <DetailItem
              label="Provider"
              value={plan.provider?.name ?? "No provider assigned"}
            />
            <DetailItem label="Display order" value={plan.sortOrder} />
            <DetailItem label="Created" value={formatDate(plan.createdAt)} />
            <DetailItem
              label="Last updated"
              value={formatDate(plan.updatedAt)}
            />
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Eligible products
            </p>

            <div className="flex flex-wrap gap-2">
              {plan.productTypes.map((type) => (
                <span
                  key={type}
                  className="rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 dark:bg-sky-950/50 dark:text-sky-300"
                >
                  {formatLabel(type)}
                </span>
              ))}
            </div>
          </div>
        </Section>

        <Section
          title="Premium configuration"
          description="How the customer premium is calculated."
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <DetailItem
              label="Calculation method"
              value={formatLabel(premium.calculation)}
            />
            <DetailItem label="Currency" value={premium.currency} />
            {premium.calculation === "FIXED" && (
              <DetailItem
                label="Fixed premium"
                value={formatMoney(premium.fixedAmount, premium.currency)}
              />
            )}
            {premium.calculation === "PERCENTAGE" && (
              <DetailItem
                label="Premium rate"
                value={premium.rate === null ? "—" : `${premium.rate}%`}
              />
            )}
            <DetailItem
              label="Minimum premium"
              value={formatMoney(premium.minimum, premium.currency)}
            />
            <DetailItem
              label="Maximum premium"
              value={formatMoney(premium.maximum, premium.currency)}
            />
          </div>

          {premium.calculation === "PROVIDER_QUOTE" && (
            <p className="mt-5 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
              Premiums for this plan require a provider quote.
            </p>
          )}
        </Section>

        <Section
          title="Eligibility and coverage"
          description="The product amount and coverage duration requirements."
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <DetailItem
              label="Minimum eligible amount"
              value={formatMoney(eligibility.minimumAmount, premium.currency)}
            />
            <DetailItem
              label="Maximum eligible amount"
              value={formatMoney(eligibility.maximumAmount, premium.currency)}
            />
            <DetailItem
              label="Coverage duration"
              value={formatLabel(coverage.duration)}
            />
            <DetailItem
              label="Fixed duration"
              value={
                coverage.duration === "FIXED_DAYS"
                  ? `${coverage.durationDays ?? "—"} days`
                  : "Matches product duration"
              }
            />
          </div>
        </Section>

        <Section
          title="Plan terms"
          description="Terms version and attached documentation."
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <DetailItem
              label="Terms version"
              value={plan.terms.version || "Not specified"}
            />
            <DetailItem
              label="Terms document"
              value={
                plan.terms.fileAttached ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    Attached
                  </span>
                ) : (
                  "No document attached"
                )
              }
            />
          </div>

          <div className="mt-5 border-t border-slate-100 pt-5 dark:border-slate-800">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Terms and conditions
            </p>

            {plan.terms.items.length > 0 ? (
              <div className="space-y-4">
                {plan.terms.items.map((term, index) => (
                  <div key={`${term.title}-${index}`}>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {term.title}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
                      {term.description}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No terms have been added.
              </p>
            )}
          </div>
        </Section>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Benefits">
          {plan.benefits.length > 0 ? (
            <ul className="space-y-4">
              {plan.benefits.map((benefit, index) => (
                <li key={`${benefit.title}-${index}`} className="flex gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {benefit.title}
                    </p>
                    {benefit.description && (
                      <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
                        {benefit.description}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No benefits have been configured.
            </p>
          )}
        </Section>

        <Section title="Exclusions">
          {plan.exclusions.length > 0 ? (
            <ul className="space-y-4">
              {plan.exclusions.map((exclusion, index) => (
                <li key={`${exclusion.title}-${index}`} className="flex gap-3">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {exclusion.title}
                    </p>
                    {exclusion.description && (
                      <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
                        {exclusion.description}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No exclusions have been configured.
            </p>
          )}
        </Section>
      </div>

      <InsurancePlanStatusControl
        planId={plan.id}
        currentStatus={plan.status}
      />

      <Section
        title="Recent policies"
        description="The latest policies issued or created under this plan."
      >
        {plan.policies.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="px-3 py-3 font-semibold">Policy</th>
                  <th className="px-3 py-3 font-semibold">Customer</th>
                  <th className="px-3 py-3 font-semibold">Premium</th>
                  <th className="px-3 py-3 font-semibold">Coverage</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 font-semibold">Created</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {plan.policies.map((policy) => (
                  <tr key={policy.id}>
                    <td className="px-3 py-4">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {policy.policyNumber}
                      </span>
                    </td>
                    <td className="px-3 py-4">
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                        {policy.customer.name || "Unnamed customer"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {policy.customer.email}
                      </p>
                    </td>
                    <td className="px-3 py-4 text-sm text-slate-700 dark:text-slate-300">
                      {formatMoney(policy.premiumAmount, policy.currency)}
                    </td>
                    <td className="px-3 py-4">
                      <p className="text-sm text-slate-700 dark:text-slate-300">
                        {formatMoney(policy.coverageAmount, policy.currency)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatDate(policy.coverageStartDate)} –{" "}
                        {formatDate(policy.coverageEndDate)}
                      </p>
                    </td>
                    <td className="px-3 py-4">
                      <StatusBadge status={policy.status} />
                    </td>
                    <td className="px-3 py-4 text-sm text-slate-500">
                      {formatDate(policy.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <Clock3 className="h-8 w-8 text-slate-300 dark:text-slate-600" />
            <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
              No policies yet
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Policies created under this insurance plan will appear here.
            </p>
          </div>
        )}
      </Section>
      <DeleteInsurancePlanDialog
        planId={plan.id}
        planName={plan.name}
        planStatus={plan.status}
        policyCount={plan.statistics.totalPolicies}
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
      />
    </div>
  );
}
