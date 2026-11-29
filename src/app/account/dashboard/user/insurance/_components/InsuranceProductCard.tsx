import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  PiggyBank,
  Shield,
  ShieldCheck,
  TrendingUp,
  XCircle,
} from "lucide-react";

import { CancelInsurancePolicyButton } from "./CancelInsurancePolicyButton";
import { formatInsuranceCurrency } from "../_lib/insuranceOverview.utils";
import type { InsuranceItem } from "../_lib/insuranceOverview.types";

type InsuranceProductCardProps = {
  item: InsuranceItem;
};

function formatDate(value: string | null): string {
  if (!value) return "Not available";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function formatStatus(status: string): string {
  return status
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function getPolicyStatusStyles(status: string) {
  switch (status) {
    case "ACTIVE":
      return {
        label: "Active",
        className:
          "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-400",
        icon: CheckCircle2,
      };

    case "PENDING_PAYMENT":
    case "PAYMENT_PROCESSING":
    case "PENDING_ISSUANCE":
      return {
        label: formatStatus(status),
        className:
          "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-400",
        icon: Clock3,
      };

    case "PAYMENT_FAILED":
    case "DECLINED":
      return {
        label: formatStatus(status),
        className:
          "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400",
        icon: AlertCircle,
      };

    case "CANCELLED":
      return {
        label: "Cancelled",
        className:
          "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
        icon: XCircle,
      };

    default:
      return {
        label: formatStatus(status),
        className:
          "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
        icon: Shield,
      };
  }
}

function getPurchaseUrl(item: InsuranceItem): string {
  const productType =
    item.type === "INVESTMENT" ? "INVESTMENT_ORDER" : "SAVINGS_ACCOUNT";

  return `/account/dashboard/user/insurance/purchase/plans?productType=${productType}&productId=${encodeURIComponent(item.id)}`;
}

function getCheckoutUrl(policyId: string): string {
  return `/account/dashboard/checkout?targetType=INSURANCE_POLICY&targetId=${encodeURIComponent(policyId)}`;
}

export default function InsuranceProductCard({
  item,
}: InsuranceProductCardProps) {
  const isInvestment = item.type === "INVESTMENT";
  const ProductIcon = isInvestment ? TrendingUp : PiggyBank;
  const policy = item.policy;

  const policyStyles = policy ? getPolicyStatusStyles(policy.status) : null;
  const PolicyStatusIcon = policyStyles?.icon;

  const canContinuePayment =
    policy !== null &&
    ["PENDING_PAYMENT", "PAYMENT_PROCESSING"].includes(policy.status);

  const isPendingIssuance = policy?.status === "PENDING_ISSUANCE";
  const isActivePolicy = policy?.status === "ACTIVE";
  const isCancelledPolicy = policy?.status === "CANCELLED";

  const canPurchase = item.isEligible && (policy === null || isCancelledPolicy);

  const canCancelPolicy =
    policy !== null &&
    ["PENDING_PAYMENT", "PAYMENT_FAILED", "DECLINED"].includes(policy.status);

  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-slate-700">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-5 dark:border-slate-800">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
            <ProductIcon size={21} />
          </div>

          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {isInvestment ? "Investment" : "Savings"}
            </p>

            <h3 className="mt-1 truncate text-base font-semibold text-slate-950 dark:text-white">
              {item.name}
            </h3>

            <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
              {item.subtitle}
            </p>
          </div>
        </div>

        {policy && policyStyles && PolicyStatusIcon ? (
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${policyStyles.className}`}
          >
            <PolicyStatusIcon size={13} />
            {policyStyles.label}
          </span>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            <Shield size={13} />
            Uninsured
          </span>
        )}
      </div>

      <div className="space-y-4 p-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isInvestment ? "Investment amount" : "Current balance"}
            </p>

            <p className="mt-1 text-base font-semibold tabular-nums text-slate-950 dark:text-white">
              {formatInsuranceCurrency(item.amount, item.currency)}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Product status
            </p>

            <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-300">
              {formatStatus(item.status)}
            </p>
          </div>
        </div>

        {policy ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck
                  size={17}
                  className="text-sky-600 dark:text-sky-400"
                />

                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {policy.planName}
                </p>
              </div>

              <span className="text-xs text-slate-500 dark:text-slate-400">
                Policy
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Coverage amount
                </p>

                <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                  {formatInsuranceCurrency(
                    policy.coverageAmount,
                    policy.currency,
                  )}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Premium
                </p>

                <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                  {formatInsuranceCurrency(
                    policy.premiumAmount,
                    policy.currency,
                  )}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2 border-t border-slate-200 pt-3 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Policy number
                </p>

                <p className="mt-1 truncate font-mono text-xs font-medium text-slate-700 dark:text-slate-300">
                  {policy.policyNumber}
                </p>
              </div>

              {isActivePolicy ? (
                <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 size={14} />
                  Coverage issued
                </div>
              ) : isPendingIssuance ? (
                <div className="flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                  <Clock3 size={14} />
                  Payment received
                </div>
              ) : canContinuePayment ? (
                <div className="flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                  <Clock3 size={14} />
                  Payment required
                </div>
              ) : isCancelledPolicy ? (
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <XCircle size={14} />
                  Application cancelled
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <FileText size={14} />
                  Policy not active
                </div>
              )}
            </div>

            {isActivePolicy && (
              <div className="mt-3 grid grid-cols-2 gap-4 border-t border-slate-200 pt-3 dark:border-slate-800">
                <div>
                  <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <CalendarDays size={12} />
                    Coverage starts
                  </p>

                  <p className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                    {formatDate(policy.coverageStartsAt)}
                  </p>
                </div>

                <div>
                  <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <CalendarDays size={12} />
                    Coverage ends
                  </p>

                  <p className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                    {formatDate(policy.coverageEndsAt)}
                  </p>
                </div>
              </div>
            )}

            {isPendingIssuance && (
              <p className="mt-3 border-t border-slate-200 pt-3 text-xs leading-5 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                Your premium payment has been received. Your coverage will
                become active after the policy has been issued.
              </p>
            )}

            {isCancelledPolicy && (
              <p className="mt-3 border-t border-slate-200 pt-3 text-xs leading-5 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                This application has been cancelled. You can submit a new
                insurance application if this product remains eligible.
              </p>
            )}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-900/50">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <Shield size={16} />
              </div>

              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  No insurance policy
                </p>

                <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                  {item.isEligible
                    ? "This product meets the current eligibility requirements for insurance."
                    : (item.eligibilityMessage ??
                      "This product does not currently meet the insurance eligibility requirements.")}
                </p>
              </div>
            </div>
          </div>
        )}

        {policy &&
          !item.isEligible &&
          !isActivePolicy &&
          !isPendingIssuance &&
          !canContinuePayment &&
          item.eligibilityMessage && (
            <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/50 dark:bg-amber-950/20">
              <AlertCircle
                size={17}
                className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
              />

              <div>
                <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                  Insurance currently unavailable
                </p>

                <p className="mt-1 text-xs leading-5 text-amber-700 dark:text-amber-400">
                  {item.eligibilityMessage}
                </p>
              </div>
            </div>
          )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Added {formatDate(item.createdAt)}
          </p>

          {canPurchase ? (
            <Link
              href={getPurchaseUrl(item)}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-sky-700"
            >
              {isCancelledPolicy ? "Purchase again" : "Get coverage"}
              <ArrowUpRight size={14} />
            </Link>
          ) : canContinuePayment && policy ? (
            <Link
              href={getCheckoutUrl(policy.id)}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-sky-700"
            >
              Continue payment
              <ArrowUpRight size={14} />
            </Link>
          ) : isActivePolicy ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <ShieldCheck size={14} />
              Coverage active
            </span>
          ) : isPendingIssuance ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
              <Clock3 size={14} />
              Awaiting issuance
            </span>
          ) : policy && !isCancelledPolicy ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <FileText size={14} />
              Policy record
            </span>
          ) : !canPurchase ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 dark:text-slate-500">
              Not yet eligible
            </span>
          ) : null}
        </div>

        {canCancelPolicy && policy && (
          <div className="flex justify-end border-t border-slate-100 pt-3 dark:border-slate-800">
            <CancelInsurancePolicyButton
              policyId={policy.id}
              policyNumber={policy.policyNumber}
              status={policy.status}
            />
          </div>
        )}
      </div>
    </article>
  );
}
