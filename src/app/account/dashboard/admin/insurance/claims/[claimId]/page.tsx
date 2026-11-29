import { notFound } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { requireDashboardRoleAccess } from "@/lib/permissions/requireDashboardRoleAccess";

import type { InsuranceClaimDetailsDTO } from "@/lib/types/insurance/insurance-claim-details.dto";
import { InsuranceClaimDetailsClient } from "../../_components/InsuranceClaimDetailsClient";

type InsuranceClaimPageProps = {
  params: Promise<{
    claimId: string;
  }>;
};

export default async function InsuranceClaimDetailsPage({
  params,
}: InsuranceClaimPageProps) {
  await requireDashboardRoleAccess(["ADMIN", "SUPER_ADMIN"]);

  const { claimId } = await params;

  const claim = await prisma.insuranceClaim.findUnique({
    where: {
      id: claimId,
    },
    select: {
      id: true,
      claimReference: true,
      status: true,
      description: true,
      requestedAmount: true,
      approvedAmount: true,
      settledAmount: true,
      settlementReference: true,
      currency: true,
      submittedAt: true,
      reviewedAt: true,
      resolvedAt: true,
      settledAt: true,
      decisionReason: true,
      createdAt: true,
      updatedAt: true,

      insurancePolicy: {
        select: {
          id: true,
          policyNumber: true,
          status: true,
          premiumAmount: true,
          coverageAmount: true,
          currency: true,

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
        },
      },
    },
  });

  if (!claim) {
    notFound();
  }

  const claimDTO: InsuranceClaimDetailsDTO = {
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

    settlementReference: claim.settlementReference,

    currency: claim.currency,

    submittedAt: claim.submittedAt.toISOString(),
    reviewedAt: claim.reviewedAt?.toISOString() ?? null,
    resolvedAt: claim.resolvedAt?.toISOString() ?? null,
    settledAt: claim.settledAt?.toISOString() ?? null,

    decisionReason: claim.decisionReason,

    customer: {
      investorProfileId: claim.insurancePolicy.investorProfile.id,
      name:
        claim.insurancePolicy.investorProfile.user.name ?? "Unknown customer",
      email: claim.insurancePolicy.investorProfile.user.email,
    },

    policy: {
      id: claim.insurancePolicy.id,
      policyNumber: claim.insurancePolicy.policyNumber,
      status: claim.insurancePolicy.status,
      premiumAmount: Number(claim.insurancePolicy.premiumAmount),
      coverageAmount: Number(claim.insurancePolicy.coverageAmount),
      currency: claim.insurancePolicy.currency,
    },

    plan: {
      id: claim.insurancePolicy.insurancePlan.id,
      name: claim.insurancePolicy.insurancePlan.name,
      description: claim.insurancePolicy.insurancePlan.description,
      provider: claim.insurancePolicy.insurancePlan.provider?.name ?? null,
    },

    createdAt: claim.createdAt.toISOString(),
    updatedAt: claim.updatedAt.toISOString(),
  };

  return <InsuranceClaimDetailsClient claim={claimDTO} />;
}
