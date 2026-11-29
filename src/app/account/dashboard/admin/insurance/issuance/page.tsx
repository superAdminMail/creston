import { requireDashboardRoleAccess } from "@/lib/permissions/requireDashboardRoleAccess";
import { prisma } from "@/lib/prisma";
import InsuranceIssuanceClient from "./_components/InsuranceIssuanceClient";

export const dynamic = "force-dynamic";

type InsuranceProductType = "INVESTMENT" | "SAVINGS" | "UNKNOWN";

export default async function InsuranceIssuancePage() {
  await requireDashboardRoleAccess(["ADMIN", "SUPER_ADMIN"]);

  const policies = await prisma.insurancePolicy.findMany({
    where: {
      status: "PENDING_ISSUANCE",
      payments: {
        some: {
          status: "SUCCEEDED",
        },
      },
    },
    orderBy: {
      purchasedAt: "desc",
    },
    include: {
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
          name: true,
        },
      },
      investmentOrder: {
        select: {
          id: true,
        },
      },
      savingsAccount: {
        select: {
          id: true,
        },
      },
      payments: {
        where: {
          status: "SUCCEEDED",
        },
        orderBy: [
          {
            paidAt: "desc",
          },
          {
            createdAt: "desc",
          },
        ],
        select: {
          id: true,
          amount: true,
          currency: true,
          paidAt: true,
          createdAt: true,
          reference: true,
        },
      },
    },
  });

  const queue = policies.map((policy) => {
    const successfulPayments = policy.payments;
    const latestPayment = successfulPayments[0];

    const productType: InsuranceProductType = policy.investmentOrder
      ? "INVESTMENT"
      : policy.savingsAccount
        ? "SAVINGS"
        : "UNKNOWN";

    return {
      id: policy.id,
      policyNumber: policy.policyNumber,
      status: policy.status,
      customerName: policy.investorProfile.user.name,
      customerEmail: policy.investorProfile.user.email,
      planName: policy.insurancePlan.name,
      productType,
      productReference:
        policy.investmentOrder?.id ?? policy.savingsAccount?.id ?? null,
      premiumAmount: policy.premiumAmount.toNumber(),
      coverageAmount: policy.coverageAmount.toNumber(),
      currency: policy.currency,
      purchasedAt: policy.purchasedAt.toISOString(),
      paymentConfirmedAt: (
        latestPayment?.paidAt ??
        latestPayment?.createdAt ??
        policy.purchasedAt
      ).toISOString(),
      amountReceived: successfulPayments.reduce(
        (total, payment) => total + payment.amount.toNumber(),
        0,
      ),
    };
  });

  return <InsuranceIssuanceClient policies={queue} />;
}
