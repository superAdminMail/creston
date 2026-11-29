import { notFound } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { requireDashboardRoleAccess } from "@/lib/permissions/requireDashboardRoleAccess";

import type { InsurancePolicyDetailsDTO } from "@/lib/types/insurance/insurance-policy-details.dto";
import InsurancePolicyDetailsClient from "../../_components/InsurancePolicyDetailsClient";

type InsurancePolicyDetailsPageProps = {
  params: Promise<{
    policyId: string;
  }>;
};

export default async function InsurancePolicyDetailsPage({
  params,
}: InsurancePolicyDetailsPageProps) {
  await requireDashboardRoleAccess(["ADMIN", "SUPER_ADMIN"]);

  const { policyId } = await params;

  const policy = await prisma.insurancePolicy.findUnique({
    where: {
      id: policyId,
    },
    include: {
      investorProfile: {
        select: {
          id: true,
          user: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      },
      insurancePlan: {
        select: {
          id: true,
          name: true,
          description: true,
          provider: {
            select: {
              name: true,
            },
          },
        },
      },
      investmentOrder: {
        select: {
          id: true,
          status: true,
          investmentPlan: {
            select: {
              name: true,
            },
          },
        },
      },
      savingsAccount: {
        select: {
          id: true,
          name: true,
          status: true,
        },
      },

      payments: {
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          reference: true,
          amount: true,
          currency: true,
          status: true,
          paymentProvider: true,
          providerReference: true,
          paidAt: true,
          createdAt: true,
        },
      },
      claims: {
        orderBy: {
          submittedAt: "desc",
        },
        select: {
          id: true,
          claimReference: true,
          status: true,
          description: true,
          requestedAmount: true,
          approvedAmount: true,
          settledAmount: true,
          currency: true,
          submittedAt: true,
          reviewedAt: true,
          resolvedAt: true,
          settledAt: true,
          decisionReason: true,
        },
      },
    },
  });

  if (!policy) {
    notFound();
  }

  const hasInvestmentOrder = Boolean(policy.investmentOrder);
  const hasSavingsAccount = Boolean(policy.savingsAccount);

  if (hasInvestmentOrder === hasSavingsAccount) {
    notFound();
  }

  const product = policy.investmentOrder
    ? {
        type: "INVESTMENT_ORDER" as const,
        id: policy.investmentOrder.id,
        name: policy.investmentOrder.investmentPlan.name,
        status: policy.investmentOrder.status,
      }
    : {
        type: "SAVINGS_ACCOUNT" as const,
        id: policy.savingsAccount!.id,
        name: policy.savingsAccount!.name,
        status: policy.savingsAccount!.status,
      };

  const policyDTO: InsurancePolicyDetailsDTO = {
    id: policy.id,
    policyNumber: policy.policyNumber,
    status: policy.status,

    product,

    customer: {
      investorProfileId: policy.investorProfile.id,
      name: policy.investorProfile.user.name,
      email: policy.investorProfile.user.email,
    },

    plan: {
      id: policy.insurancePlan.id,
      name: policy.insurancePlan.name,
      description: policy.insurancePlan.description,
      provider: policy.insurancePlan.provider?.name ?? null,
    },

    financials: {
      premiumAmount: Number(policy.premiumAmount),
      coverageAmount: Number(policy.coverageAmount),
      currency: policy.currency,
    },

    coverage: {
      startsAt: policy.coverageStartsAt?.toISOString() ?? null,
      endsAt: policy.coverageEndsAt?.toISOString() ?? null,
      purchasedAt: policy.purchasedAt.toISOString(),
      issuedAt: policy.issuedAt?.toISOString() ?? null,
      cancelledAt: policy.cancelledAt?.toISOString() ?? null,
      expiredAt: policy.expiredAt?.toISOString() ?? null,
    },

    terms: {
      acceptedVersion: policy.acceptedTermsVersion,
      acceptedAt: policy.termsAcceptedAt?.toISOString() ?? null,
      snapshot: policy.termsSnapshot,
    },

    planSnapshot: policy.planSnapshot,

    providerPolicyReference: policy.providerPolicyReference,

    payments: policy.payments.map((payment) => ({
      id: payment.id,
      reference: payment.reference,
      amount: Number(payment.amount),
      currency: payment.currency,
      status: payment.status,
      paymentProvider: payment.paymentProvider,
      providerReference: payment.providerReference,
      paidAt: payment.paidAt?.toISOString() ?? null,
      createdAt: payment.createdAt.toISOString(),
    })),

    claims: policy.claims.map((claim) => ({
      id: claim.id,
      claimReference: claim.claimReference,
      status: claim.status,
      description: claim.description,
      requestedAmount:
        claim.requestedAmount === null ? null : Number(claim.requestedAmount),
      approvedAmount:
        claim.approvedAmount === null ? null : Number(claim.approvedAmount),
      settledAmount:
        claim.settledAmount === null ? null : Number(claim.settledAmount),
      currency: claim.currency,
      submittedAt: claim.submittedAt.toISOString(),
      reviewedAt: claim.reviewedAt?.toISOString() ?? null,
      resolvedAt: claim.resolvedAt?.toISOString() ?? null,
      settledAt: claim.settledAt?.toISOString() ?? null,
      decisionReason: claim.decisionReason,
    })),

    createdAt: policy.createdAt.toISOString(),
    updatedAt: policy.updatedAt.toISOString(),
  };

  return <InsurancePolicyDetailsClient policy={policyDTO} />;
}
