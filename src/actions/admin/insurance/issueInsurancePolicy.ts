"use server";

import { revalidatePath } from "next/cache";

import {
  InsurancePaymentStatus,
  InsurancePolicyStatus,
  UserRole,
} from "@/generated/prisma";

import type { Prisma } from "@/generated/prisma";

import { getCurrentUserId } from "@/lib/getCurrentUser";
import { prisma } from "@/lib/prisma";
import { logAuditEvent } from "@/lib/audit/logAuditEvent";

type IssueInsurancePolicyInput = {
  policyId: string;
};

type IssueInsurancePolicyResult = {
  ok: boolean;
  message: string;
};

function getMetadataObject(
  metadata: Prisma.JsonValue | null,
): Prisma.JsonObject {
  if (metadata && typeof metadata === "object" && !Array.isArray(metadata)) {
    return metadata as Prisma.JsonObject;
  }

  return {};
}

const SAVINGS_COVERAGE_DAYS = 30;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export async function issueInsurancePolicy(
  input: IssueInsurancePolicyInput,
): Promise<IssueInsurancePolicyResult> {
  try {
    const userId = await getCurrentUserId();

    if (!userId) {
      return {
        ok: false,
        message: "You must be signed in to perform this action.",
      };
    }

    const admin = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        role: true,
        isDeleted: true,
        isSuspended: true,
      },
    });

    if (
      !admin ||
      admin.isDeleted ||
      admin.isSuspended ||
      (admin.role !== UserRole.ADMIN && admin.role !== UserRole.SUPER_ADMIN)
    ) {
      return {
        ok: false,
        message: "You are not authorized to perform this action.",
      };
    }

    const policyId = input.policyId?.trim();

    if (!policyId) {
      return {
        ok: false,
        message: "A valid insurance policy is required.",
      };
    }

    const result = await prisma.$transaction(async (tx) => {
      const policy = await tx.insurancePolicy.findUnique({
        where: { id: policyId },
        select: {
          id: true,
          policyNumber: true,
          investorProfileId: true,
          investmentOrderId: true,
          savingsAccountId: true,
          status: true,
          metadata: true,
          investorProfile: {
            select: {
              userId: true,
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
              investorProfileId: true,
              amount: true,
              amountPaid: true,
              paidAt: true,
              maturityDate: true,
              isMatured: true,
              isWithdrawn: true,
              status: true,
            },
          },
          savingsAccount: {
            select: {
              id: true,
              investorProfileId: true,
              status: true,
              savingsProduct: {
                select: {
                  isActive: true,
                },
              },
            },
          },
          payments: {
            where: {
              status: InsurancePaymentStatus.SUCCEEDED,
            },
            select: {
              id: true,
            },
          },
        },
      });

      if (!policy) {
        return {
          ok: false,
          message: "Insurance policy not found.",
        };
      }

      if (policy.status !== InsurancePolicyStatus.PENDING_ISSUANCE) {
        return {
          ok: false,
          message: "This purchase is not awaiting issuance.",
        };
      }

      if (policy.payments.length < 1) {
        return {
          ok: false,
          message:
            "A completed payment is required before this purchase can be issued.",
        };
      }

      const hasInvestmentOrder = Boolean(policy.investmentOrderId);
      const hasSavingsAccount = Boolean(policy.savingsAccountId);

      if (hasInvestmentOrder === hasSavingsAccount) {
        return {
          ok: false,
          message:
            "This policy must be linked to exactly one eligible investment or savings product.",
        };
      }

      const issuedAt = new Date();
      let coverageEndsAt: Date;

      if (policy.investmentOrder) {
        const order = policy.investmentOrder;

        if (
          order.investorProfileId !== policy.investorProfileId ||
          order.status !== "CONFIRMED" ||
          !order.paidAt ||
          Number(order.amountPaid) < Number(order.amount) ||
          order.isMatured ||
          order.isWithdrawn
        ) {
          return {
            ok: false,
            message:
              "The linked investment order is no longer eligible for insurance issuance.",
          };
        }

        if (!order.maturityDate || order.maturityDate <= issuedAt) {
          return {
            ok: false,
            message:
              "This investment has no valid future maturity date. The insurance policy cannot be issued.",
          };
        }

        coverageEndsAt = order.maturityDate;
      } else if (policy.savingsAccount) {
        const account = policy.savingsAccount;

        if (
          account.investorProfileId !== policy.investorProfileId ||
          account.status !== "ACTIVE" ||
          !account.savingsProduct.isActive
        ) {
          return {
            ok: false,
            message:
              "The linked savings account or savings product is no longer eligible for insurance issuance.",
          };
        }

        coverageEndsAt = new Date(
          issuedAt.getTime() + SAVINGS_COVERAGE_DAYS * MILLISECONDS_PER_DAY,
        );
      } else {
        return {
          ok: false,
          message: "The linked financial product could not be verified.",
        };
      }

      const confirmedPaymentId = policy.payments[0].id;
      const metadata = getMetadataObject(policy.metadata);

      const updated = await tx.insurancePolicy.updateMany({
        where: {
          id: policy.id,
          status: InsurancePolicyStatus.PENDING_ISSUANCE,
          payments: {
            some: {
              status: InsurancePaymentStatus.SUCCEEDED,
            },
          },
        },
        data: {
          status: InsurancePolicyStatus.ACTIVE,
          issuedAt,
          coverageStartsAt: issuedAt,
          coverageEndsAt,
          metadata: {
            ...metadata,
            issuance: {
              status: "ISSUED",
              issuedBy: admin.id,
              issuedAt: issuedAt.toISOString(),
              coverageStartsAt: issuedAt.toISOString(),
              coverageEndsAt: coverageEndsAt.toISOString(),
              coverageDurationDays: policy.investmentOrder
                ? null
                : SAVINGS_COVERAGE_DAYS,
              confirmedPaymentId,
            },
          },
        },
      });

      if (updated.count !== 1) {
        return {
          ok: false,
          message:
            "This purchase has already been processed or is no longer eligible for issuance.",
        };
      }

      await logAuditEvent({
        actorUserId: admin.id,
        action: "insurance-policy.issued",
        entityType: "InsurancePolicy",
        entityId: policy.id,
        description: `Insurance policy "${policy.policyNumber}" was issued and activated.`,
        metadata: {
          policyNumber: policy.policyNumber,
          previousStatus: InsurancePolicyStatus.PENDING_ISSUANCE,
          newStatus: InsurancePolicyStatus.ACTIVE,
          confirmedPaymentId,
          coverageStartsAt: issuedAt.toISOString(),
          coverageEndsAt: coverageEndsAt.toISOString(),
        },
        db: tx,
      });

      const notificationKey = `insurance-policy-issued:${policy.id}`;

      await tx.notification.upsert({
        where: {
          key: notificationKey,
        },
        create: {
          userId: policy.investorProfile.userId,
          type: "INSURANCE_POLICY_ISSUED",
          key: notificationKey,
          title: "Insurance policy activated",
          message: `Your ${policy.insurancePlan.name} insurance policy (${policy.policyNumber}) has been issued and is now active.`,
          link: "/account/dashboard/user/insurance",
          metadata: {
            insurancePolicyId: policy.id,
            policyNumber: policy.policyNumber,
            insurancePlanName: policy.insurancePlan.name,
            status: InsurancePolicyStatus.ACTIVE,
            coverageStartsAt: issuedAt.toISOString(),
            coverageEndsAt: coverageEndsAt.toISOString(),
          },
        },
        update: {
          title: "Insurance policy activated",
          message: `Your ${policy.insurancePlan.name} insurance policy (${policy.policyNumber}) has been issued and is now active.`,
          link: "/account/dashboard/user/insurance",
          read: false,
          metadata: {
            insurancePolicyId: policy.id,
            policyNumber: policy.policyNumber,
            insurancePlanName: policy.insurancePlan.name,
            status: InsurancePolicyStatus.ACTIVE,
            coverageStartsAt: issuedAt.toISOString(),
            coverageEndsAt: coverageEndsAt.toISOString(),
          },
        },
      });

      return {
        ok: true,
        message: "Insurance policy issued and activated successfully.",
        policyId: policy.id,
      };
    });

    if (result.ok && "policyId" in result) {
      revalidatePath("/account/dashboard/admin/insurance/policies");
      revalidatePath(
        `/account/dashboard/admin/insurance/policies/${result.policyId}`,
      );
      revalidatePath("/account/dashboard/admin/insurance");
      revalidatePath("/account/dashboard/user/insurance");
      revalidatePath("/account/dashboard/notifications");
    }

    return {
      ok: result.ok,
      message: result.message,
    };
  } catch (error) {
    console.error("Issue insurance policy error:", error);

    return {
      ok: false,
      message: "Unable to issue the insurance policy. Please try again.",
    };
  }
}
