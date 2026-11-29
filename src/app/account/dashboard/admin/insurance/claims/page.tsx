import { InsuranceClaimStatus } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { requireDashboardRoleAccess } from "@/lib/permissions/requireDashboardRoleAccess";

import type {
  InsuranceClaimDirectoryItemDTO,
  InsuranceClaimDirectoryStatsDTO,
} from "@/lib/types/insurance/insurance-claim.dto";
import { InsuranceClaimsClient } from "../_components/InsuranceClaimsClient";

const CLAIM_STATUSES = [
  InsuranceClaimStatus.SUBMITTED,
  InsuranceClaimStatus.UNDER_REVIEW,
  InsuranceClaimStatus.ADDITIONAL_INFORMATION_REQUIRED,
  InsuranceClaimStatus.APPROVED,
  InsuranceClaimStatus.REJECTED,
  InsuranceClaimStatus.SETTLED,
  InsuranceClaimStatus.WITHDRAWN,
] as const;

export default async function InsuranceClaimsPage() {
  await requireDashboardRoleAccess(["ADMIN", "SUPER_ADMIN"]);

  const [claims, claimGroups] = await Promise.all([
    prisma.insuranceClaim.findMany({
      orderBy: {
        submittedAt: "desc",
      },
      take: 100,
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

        insurancePolicy: {
          select: {
            id: true,
            policyNumber: true,
            status: true,
            coverageAmount: true,
            premiumAmount: true,

            investorProfile: {
              select: {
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
              },
            },
          },
        },
      },
    }),

    prisma.insuranceClaim.groupBy({
      by: ["status"],
      _count: {
        _all: true,
      },
    }),
  ]);

  const groupedStats = Object.fromEntries(
    claimGroups.map((group) => [group.status, group._count._all]),
  ) as Partial<Record<InsuranceClaimStatus, number>>;

  const stats: InsuranceClaimDirectoryStatsDTO = {
    total: CLAIM_STATUSES.reduce(
      (total, status) => total + (groupedStats[status] ?? 0),
      0,
    ),
    submitted: groupedStats[InsuranceClaimStatus.SUBMITTED] ?? 0,
    underReview: groupedStats[InsuranceClaimStatus.UNDER_REVIEW] ?? 0,
    additionalInformationRequired:
      groupedStats[InsuranceClaimStatus.ADDITIONAL_INFORMATION_REQUIRED] ?? 0,
    approved: groupedStats[InsuranceClaimStatus.APPROVED] ?? 0,
    rejected: groupedStats[InsuranceClaimStatus.REJECTED] ?? 0,
    settled: groupedStats[InsuranceClaimStatus.SETTLED] ?? 0,
    withdrawn: groupedStats[InsuranceClaimStatus.WITHDRAWN] ?? 0,
  };

  const serializedClaims: InsuranceClaimDirectoryItemDTO[] = claims.map(
    (claim) => ({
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

      policy: {
        id: claim.insurancePolicy.id,
        policyNumber: claim.insurancePolicy.policyNumber,
        status: claim.insurancePolicy.status,
        coverageAmount: Number(claim.insurancePolicy.coverageAmount),
        premiumAmount: Number(claim.insurancePolicy.premiumAmount),

        customer: {
          name:
            claim.insurancePolicy.investorProfile.user.name ??
            "Unknown customer",
          email: claim.insurancePolicy.investorProfile.user.email,
        },

        plan: {
          id: claim.insurancePolicy.insurancePlan.id,
          name: claim.insurancePolicy.insurancePlan.name,
        },
      },
    }),
  );

  return <InsuranceClaimsClient claims={serializedClaims} stats={stats} />;
}
