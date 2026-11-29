export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/getCurrentUser";
import { InsuranceOverviewClient } from "./_components/InsuranceOverviewClient";

export default async function UserInsurancePage() {
  const userId = await getCurrentUserId();

  if (!userId) {
    redirect("/auth/login");
  }

  const profile = await prisma.investorProfile.findUnique({
    where: {
      userId,
    },
    select: {
      investmentOrders: {
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          amount: true,
          amountPaid: true,
          currency: true,
          status: true,
          runtimeStatus: true,
          isMatured: true,
          isWithdrawn: true,
          maturityDate: true,
          paidAt: true,
          confirmedAt: true,
          createdAt: true,
          investmentPlan: {
            select: {
              name: true,
            },
          },
          insurancePolicies: {
            orderBy: {
              createdAt: "desc",
            },
            take: 1,
            select: {
              id: true,
              policyNumber: true,
              status: true,
              premiumAmount: true,
              coverageAmount: true,
              currency: true,
              coverageStartsAt: true,
              coverageEndsAt: true,
              purchasedAt: true,
              issuedAt: true,
              insurancePlan: {
                select: {
                  name: true,
                },
              },
              payments: {
                orderBy: {
                  createdAt: "desc",
                },
                take: 1,
                select: {
                  status: true,
                  paidAt: true,
                },
              },
            },
          },
        },
      },
      savingsAccounts: {
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          name: true,
          balance: true,
          currency: true,
          status: true,
          createdAt: true,
          savingsProduct: {
            select: {
              name: true,
              isActive: true,
            },
          },
          savingsFundingIntents: {
            where: {
              status: {
                in: ["PAID", "CREDITED"],
              },
            },
            orderBy: {
              createdAt: "desc",
            },
            take: 10,
            select: {
              status: true,
              paidAt: true,
              creditedAt: true,
            },
          },
          transactions: {
            where: {
              type: "DEPOSIT",
            },
            orderBy: {
              createdAt: "desc",
            },
            take: 1,
            select: {
              id: true,
              createdAt: true,
            },
          },
          insurancePolicies: {
            orderBy: {
              createdAt: "desc",
            },
            take: 1,
            select: {
              id: true,
              policyNumber: true,
              status: true,
              premiumAmount: true,
              coverageAmount: true,
              currency: true,
              coverageStartsAt: true,
              coverageEndsAt: true,
              purchasedAt: true,
              issuedAt: true,
              insurancePlan: {
                select: {
                  name: true,
                },
              },
              payments: {
                orderBy: {
                  createdAt: "desc",
                },
                take: 1,
                select: {
                  status: true,
                  paidAt: true,
                },
              },
            },
          },
        },
      },
    },
  });

  const now = new Date();

  const investmentOrders = (profile?.investmentOrders ?? []).map((order) => {
    const policy = order.insurancePolicies[0] ?? null;

    let eligibilityMessage: string | null = null;

    if (order.isWithdrawn) {
      eligibilityMessage =
        "This investment has already been withdrawn and is no longer eligible for insurance.";
    } else if (order.runtimeStatus === "PAUSED") {
      eligibilityMessage =
        "This investment is currently paused. Resume the investment before applying for insurance.";
    } else if (order.runtimeStatus === "COMPLETED") {
      eligibilityMessage =
        "This investment has completed and is no longer eligible for new insurance coverage.";
    } else if (order.runtimeStatus === "CLOSED") {
      eligibilityMessage = "This investment is closed and cannot be insured.";
    } else if (order.runtimeStatus === "NOT_STARTED") {
      eligibilityMessage =
        "This investment has been confirmed but has not started yet. Insurance becomes available once the investment begins.";
    } else if (
      order.isMatured ||
      (order.maturityDate !== null && order.maturityDate <= now)
    ) {
      eligibilityMessage =
        "This investment has reached maturity and is no longer eligible for new insurance coverage.";
    } else if (order.status === "CANCELLED" || order.status === "REJECTED") {
      eligibilityMessage =
        "This investment order has been cancelled or rejected and cannot be insured.";
    } else if (order.status !== "CONFIRMED") {
      eligibilityMessage =
        "Your investment payment and confirmation must be completed before insurance can be purchased.";
    } else if (
      order.paidAt === null ||
      Number(order.amountPaid) < Number(order.amount)
    ) {
      eligibilityMessage =
        "Your investment must be fully paid before it becomes eligible for insurance.";
    } else if (
      order.runtimeStatus !== "ACTIVE" &&
      order.runtimeStatus !== "ONGOING"
    ) {
      eligibilityMessage =
        "This investment is not currently in an eligible running state.";
    } else if (!order.maturityDate || order.maturityDate <= now) {
      eligibilityMessage =
        "This investment does not have a valid future maturity date for insurance coverage.";
    }

    const isEligible = eligibilityMessage === null;

    return {
      id: order.id,
      planName: order.investmentPlan.name,
      amount: Number(order.amount),
      amountPaid: Number(order.amountPaid),
      currency: order.currency,
      status: order.status,
      paidAt: order.paidAt?.toISOString() ?? null,
      confirmedAt: order.confirmedAt?.toISOString() ?? null,
      createdAt: order.createdAt.toISOString(),
      isEligible,
      eligibilityMessage,
      policy: policy
        ? {
            id: policy.id,
            policyNumber: policy.policyNumber,
            status: policy.status,
            premiumAmount: Number(policy.premiumAmount),
            coverageAmount: Number(policy.coverageAmount),
            currency: policy.currency,
            coverageStartsAt: policy.coverageStartsAt?.toISOString() ?? null,
            coverageEndsAt: policy.coverageEndsAt?.toISOString() ?? null,
            purchasedAt: policy.purchasedAt.toISOString(),
            issuedAt: policy.issuedAt?.toISOString() ?? null,
            planName: policy.insurancePlan.name,
            latestPaymentStatus: policy.payments[0]?.status ?? null,
            latestPaymentPaidAt:
              policy.payments[0]?.paidAt?.toISOString() ?? null,
          }
        : null,
    };
  });

  const savingsAccounts = (profile?.savingsAccounts ?? []).map((account) => {
    const policy = account.insurancePolicies[0] ?? null;

    const hasPaidFunding =
      account.savingsFundingIntents.length > 0 ||
      account.transactions.length > 0;

    let eligibilityMessage: string | null = null;

    if (account.status !== "ACTIVE") {
      eligibilityMessage =
        "This savings account is not currently active and cannot be insured.";
    } else if (!account.savingsProduct.isActive) {
      eligibilityMessage =
        "This savings product is currently unavailable for new insurance applications.";
    } else if (!hasPaidFunding) {
      eligibilityMessage =
        "Make your first confirmed deposit into this savings account before applying for insurance.";
    }

    const isEligible = eligibilityMessage === null;

    const latestFundingIntent = account.savingsFundingIntents[0] ?? null;

    return {
      id: account.id,
      name: account.name,
      productName: account.savingsProduct.name,
      balance: Number(account.balance),
      currency: account.currency,
      status: account.status,
      createdAt: account.createdAt.toISOString(),
      hasPaidFunding,
      lastPaidAt:
        latestFundingIntent?.paidAt?.toISOString() ??
        latestFundingIntent?.creditedAt?.toISOString() ??
        account.transactions[0]?.createdAt.toISOString() ??
        null,
      isEligible,
      eligibilityMessage,
      policy: policy
        ? {
            id: policy.id,
            policyNumber: policy.policyNumber,
            status: policy.status,
            premiumAmount: Number(policy.premiumAmount),
            coverageAmount: Number(policy.coverageAmount),
            currency: policy.currency,
            coverageStartsAt: policy.coverageStartsAt?.toISOString() ?? null,
            coverageEndsAt: policy.coverageEndsAt?.toISOString() ?? null,
            purchasedAt: policy.purchasedAt.toISOString(),
            issuedAt: policy.issuedAt?.toISOString() ?? null,
            planName: policy.insurancePlan.name,
            latestPaymentStatus: policy.payments[0]?.status ?? null,
            latestPaymentPaidAt:
              policy.payments[0]?.paidAt?.toISOString() ?? null,
          }
        : null,
    };
  });

  return (
    <InsuranceOverviewClient
      investmentOrders={investmentOrders}
      savingsAccounts={savingsAccounts}
    />
  );
}
