import {
  InsurancePaymentStatus,
  InsurancePolicyStatus,
} from "@/generated/prisma";

import { prisma } from "@/lib/prisma";
import { requireDashboardRoleAccess } from "@/lib/permissions/requireDashboardRoleAccess";
import { InsurancePolicyStatusDTO } from "@/lib/types/insurance/insurance-plan.dto";
import {
  InsurancePoliciesPageDTO,
  InsurancePolicyDirectoryItemDTO,
} from "@/lib/types/insurance/insurance-policy.dto";
import InsurancePoliciesClient from "../_components/InsurancePoliciesClient";

export default async function InsurancePoliciesPage() {
  await requireDashboardRoleAccess(["ADMIN", "SUPER_ADMIN"]);

  const [policies, policyGroups] = await Promise.all([
    prisma.insurancePolicy.findMany({
      orderBy: {
        createdAt: "desc",
      },
      take: 100,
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
        createdAt: true,
        providerPolicyReference: true,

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

        investmentOrder: {
          select: {
            id: true,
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
            savingsProduct: {
              select: {
                name: true,
              },
            },
          },
        },

        payments: {
          select: {
            status: true,
          },
        },

        _count: {
          select: {
            claims: true,
          },
        },
      },
    }),

    prisma.insurancePolicy.groupBy({
      by: ["status"],
      _count: {
        _all: true,
      },
    }),
  ]);

  const stats: InsurancePoliciesPageDTO["stats"] = {
    total: 0,
    pendingPayment: 0,
    paymentProcessing: 0,
    pendingIssuance: 0,
    active: 0,
    declined: 0,
    expired: 0,
    cancelled: 0,
    paymentFailed: 0,
  };

  for (const group of policyGroups) {
    const count = group._count._all;

    stats.total += count;

    switch (group.status) {
      case InsurancePolicyStatus.PENDING_PAYMENT:
        stats.pendingPayment = count;
        break;

      case InsurancePolicyStatus.PAYMENT_PROCESSING:
        stats.paymentProcessing = count;
        break;

      case InsurancePolicyStatus.PENDING_ISSUANCE:
        stats.pendingIssuance = count;
        break;

      case InsurancePolicyStatus.ACTIVE:
        stats.active = count;
        break;

      case InsurancePolicyStatus.DECLINED:
        stats.declined = count;
        break;

      case InsurancePolicyStatus.EXPIRED:
        stats.expired = count;
        break;

      case InsurancePolicyStatus.CANCELLED:
        stats.cancelled = count;
        break;

      case InsurancePolicyStatus.PAYMENT_FAILED:
        stats.paymentFailed = count;
        break;
    }
  }

  const serializedPolicies: InsurancePolicyDirectoryItemDTO[] = policies.map(
    (policy) => {
      const productType = policy.investmentOrder
        ? "INVESTMENT_ORDER"
        : "SAVINGS_ACCOUNT";

      const productName =
        policy.investmentOrder?.investmentPlan.name ??
        policy.savingsAccount?.savingsProduct.name ??
        policy.savingsAccount?.name ??
        "Unknown product";

      return {
        id: policy.id,
        policyNumber: policy.policyNumber,
        status: policy.status as InsurancePolicyStatusDTO,

        productType,
        productName,

        premiumAmount: Number(policy.premiumAmount),
        coverageAmount: Number(policy.coverageAmount),
        currency: policy.currency,

        coverageStartsAt: policy.coverageStartsAt?.toISOString() ?? null,
        coverageEndsAt: policy.coverageEndsAt?.toISOString() ?? null,

        purchasedAt: policy.purchasedAt.toISOString(),
        issuedAt: policy.issuedAt?.toISOString() ?? null,
        createdAt: policy.createdAt.toISOString(),

        providerPolicyReference: policy.providerPolicyReference,

        customer: {
          name: policy.investorProfile.user.name,
          email: policy.investorProfile.user.email,
        },

        plan: {
          id: policy.insurancePlan.id,
          name: policy.insurancePlan.name,
        },

        paymentSummary: {
          totalPayments: policy.payments.length,
          successfulPayments: policy.payments.filter(
            (payment) => payment.status === InsurancePaymentStatus.SUCCEEDED,
          ).length,
        },

        claimSummary: {
          totalClaims: policy._count.claims,
        },
      };
    },
  );

  const pageData: InsurancePoliciesPageDTO = {
    policies: serializedPolicies,
    stats,
  };

  return <InsurancePoliciesClient {...pageData} />;
}
