import {
  InsuranceClaimStatus,
  InsurancePaymentStatus,
  InsurancePlanStatus,
  InsurancePolicyStatus,
} from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { requireDashboardRoleAccess } from "@/lib/permissions/requireDashboardRoleAccess";

import InsuranceOverviewClient from "./_components/InsuranceOverviewClient";

export default async function AdminInsurancePage() {
  await requireDashboardRoleAccess(["ADMIN", "SUPER_ADMIN"]);

  const [
    totalPlans,
    activePlans,
    totalPolicies,
    activePolicies,
    pendingIssuance,
    pendingPayments,
    paymentProofsAwaitingReview,
    claimsAwaitingReview,
  ] = await Promise.all([
    prisma.insurancePlan.count(),

    prisma.insurancePlan.count({
      where: { status: InsurancePlanStatus.ACTIVE },
    }),

    prisma.insurancePolicy.count(),

    prisma.insurancePolicy.count({
      where: { status: InsurancePolicyStatus.ACTIVE },
    }),

    prisma.insurancePolicy.count({
      where: { status: InsurancePolicyStatus.PENDING_ISSUANCE },
    }),

    prisma.insurancePayment.count({
      where: {
        status: {
          in: [
            InsurancePaymentStatus.INITIATED,
            InsurancePaymentStatus.PENDING_REVIEW,
            InsurancePaymentStatus.PROCESSING,
          ],
        },
      },
    }),

    prisma.insurancePayment.count({
      where: {
        status: InsurancePaymentStatus.PENDING_REVIEW,
      },
    }),

    prisma.insuranceClaim.count({
      where: {
        status: {
          in: [
            InsuranceClaimStatus.SUBMITTED,
            InsuranceClaimStatus.UNDER_REVIEW,
            InsuranceClaimStatus.ADDITIONAL_INFORMATION_REQUIRED,
          ],
        },
      },
    }),
  ]);

  return (
    <InsuranceOverviewClient
      stats={{
        totalPlans,
        activePlans,
        totalPolicies,
        activePolicies,
        pendingIssuance,
        pendingPayments,
        paymentProofsAwaitingReview,
        claimsAwaitingReview,
      }}
    />
  );
}
