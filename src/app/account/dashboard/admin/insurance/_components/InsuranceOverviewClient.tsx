"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  ClipboardCheck,
  FileCheck2,
  FileText,
  ShieldCheck,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

import { AdminOperationsShell } from "../../_components/AdminOperationsShell";

type InsuranceOverviewStats = {
  totalPlans: number;
  activePlans: number;
  totalPolicies: number;
  activePolicies: number;
  pendingIssuance: number;
  pendingPayments: number;
  paymentProofsAwaitingReview: number;
  claimsAwaitingReview: number;
};

type InsuranceOverviewClientProps = {
  stats: InsuranceOverviewStats;
};

const insuranceModules = [
  {
    title: "Insurance Plans",
    description:
      "Create and manage insurance products, premiums, coverage, benefits and eligibility.",
    href: "/account/dashboard/admin/insurance/plans",
    icon: ShieldCheck,
    countKey: "totalPlans",
    countLabel: "configured plans",
  },
  {
    title: "Insurance Policies",
    description:
      "Review issued policies, coverage details, insured accounts and policy statuses.",
    href: "/account/dashboard/admin/insurance/policies",
    icon: FileText,
    countKey: "totalPolicies",
    countLabel: "policy records",
  },
  {
    title: "Insurance Payments",
    description:
      "Monitor premium payments, failed transactions, pending reviews and reconciliation.",
    href: "/account/dashboard/admin/insurance/payments",
    icon: BadgeCheck,
    countKey: "pendingPayments",
    countLabel: "pending payments",
  },
  {
    title: "Insurance Claims",
    description:
      "Review submitted claims, request additional information and manage claim decisions.",
    href: "/account/dashboard/admin/insurance/claims",
    icon: ClipboardCheck,
    countKey: "claimsAwaitingReview",
    countLabel: "open claims",
  },
] as const;

export default function InsuranceOverviewClient({
  stats,
}: InsuranceOverviewClientProps) {
  const moduleCounts: Record<string, number> = {
    totalPlans: stats.totalPlans,
    totalPolicies: stats.totalPolicies,
    pendingPayments: stats.pendingPayments,
    claimsAwaitingReview: stats.claimsAwaitingReview,
  };

  return (
    <div>
      <AdminOperationsShell
        title="Insurance Management"
        description="Manage insurance products, policies, premium payments and claims."
        stats={[
          {
            title: "Active Plans",
            value: stats.activePlans.toLocaleString(),
            hint: `${stats.totalPlans.toLocaleString()} total configured plans`,
          },
          {
            title: "Active Policies",
            value: stats.activePolicies.toLocaleString(),
            hint: `${stats.totalPolicies.toLocaleString()} total policy records`,
          },
          {
            title: "Pending Payments",
            value: stats.pendingPayments.toLocaleString(),
            hint: "Initiated, processing or awaiting review",
          },
          {
            title: "Claims Awaiting Review",
            value: stats.claimsAwaitingReview.toLocaleString(),
            hint: "Submitted claims requiring attention",
          },
        ]}
      >
        <div className="space-y-6">
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {insuranceModules.map((module) => {
              const Icon = module.icon;
              const count = moduleCounts[module.countKey];

              return (
                <Link
                  key={module.title}
                  href={module.href}
                  className="group block h-full"
                >
                  <Card className="h-full border-border/70 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                    <CardContent className="flex h-full flex-col gap-5 p-5">
                      <div className="flex items-start justify-between">
                        <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <Icon className="size-5" />
                        </div>

                        <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
                      </div>

                      <div className="space-y-2">
                        <h3 className="font-semibold tracking-tight">
                          {module.title}
                        </h3>

                        <p className="text-sm leading-6 text-muted-foreground">
                          {module.description}
                        </p>
                      </div>

                      <div className="mt-auto flex items-center justify-between border-t border-border/60 pt-4">
                        <span className="text-xs text-muted-foreground">
                          {module.countLabel}
                        </span>

                        <span className="text-sm font-semibold tabular-nums">
                          {count.toLocaleString()}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <Card className="border-border/70 transition-colors hover:border-primary/30">
              <CardContent className="flex items-start gap-4 p-5">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600">
                  <BadgeCheck className="size-5" />
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold">Policy Issuance Queue</h3>

                    <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                      {stats.pendingIssuance.toLocaleString()} awaiting issuance
                    </span>
                  </div>

                  <p className="text-sm leading-6 text-muted-foreground">
                    Review policies with confirmed payments and approve issuance
                    to activate their insurance coverage.
                  </p>

                  <Link
                    href="/account/dashboard/admin/insurance/issuance"
                    className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                  >
                    Open issuance queue
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/70 transition-colors hover:border-primary/30">
              <CardContent className="flex items-start gap-4 p-5">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
                  <FileCheck2 className="size-5" />
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold">Payment Proof Review</h3>

                    <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                      {stats.paymentProofsAwaitingReview.toLocaleString()}{" "}
                      awaiting review
                    </span>
                  </div>

                  <p className="text-sm leading-6 text-muted-foreground">
                    Inspect submitted payment receipts, verify client payment
                    details and confirm or reject insurance premium payments.
                  </p>

                  <Link
                    href="/account/dashboard/admin/insurance/payments/review"
                    className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                  >
                    Open payment review queue
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          </section>
        </div>
      </AdminOperationsShell>
    </div>
  );
}
