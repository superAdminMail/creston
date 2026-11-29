"use server";

import { revalidatePath } from "next/cache";
import {
  InsurancePaymentStatus,
  InsurancePolicyStatus,
  Prisma,
} from "@/generated/prisma";

import { logAuditEvent } from "@/lib/audit/logAuditEvent";
import { getFriendlyServerError } from "@/lib/forms/actionState";
import { getCurrentUserId } from "@/lib/getCurrentUser";
import { prisma } from "@/lib/prisma";

export type CancelInsurancePolicyResult = {
  ok: boolean;
  message: string;
};

const cancellablePolicyStatuses: InsurancePolicyStatus[] = [
  InsurancePolicyStatus.PENDING_PAYMENT,
  InsurancePolicyStatus.PAYMENT_FAILED,
  InsurancePolicyStatus.DECLINED,
];

const cancellablePaymentStatuses: InsurancePaymentStatus[] = [
  InsurancePaymentStatus.INITIATED,
  InsurancePaymentStatus.FAILED,
  InsurancePaymentStatus.CANCELLED,
];

const MAX_TRANSACTION_ATTEMPTS = 3;

type CancelledPolicyDetails = {
  id: string;
  policyNumber: string;
  previousStatus: InsurancePolicyStatus;
};

export async function cancelInsurancePolicy(
  policyId: string,
): Promise<CancelInsurancePolicyResult> {
  try {
    const userId = await getCurrentUserId();

    if (!userId) {
      return {
        ok: false,
        message: "Please sign in to cancel this insurance policy.",
      };
    }

    const normalizedPolicyId = policyId.trim();

    if (!normalizedPolicyId) {
      return {
        ok: false,
        message: "A valid insurance policy is required.",
      };
    }

    let cancelledPolicy: CancelledPolicyDetails | null = null;

    for (let attempt = 1; attempt <= MAX_TRANSACTION_ATTEMPTS; attempt += 1) {
      try {
        cancelledPolicy = await prisma.$transaction(
          async (tx) => {
            const policy = await tx.insurancePolicy.findFirst({
              where: {
                id: normalizedPolicyId,
                investorProfile: {
                  userId,
                },
              },
              select: {
                id: true,
                policyNumber: true,
                status: true,
                payments: {
                  select: {
                    id: true,
                    status: true,
                  },
                },
              },
            });

            if (!policy) {
              throw new Error("This insurance policy could not be found.");
            }

            if (!cancellablePolicyStatuses.includes(policy.status)) {
              throw new Error(
                "This policy can no longer be cancelled directly. Please contact support.",
              );
            }

            const hasUnsettledPayment = policy.payments.some(
              (payment) => !cancellablePaymentStatuses.includes(payment.status),
            );

            if (hasUnsettledPayment) {
              throw new Error(
                "This policy has a payment that is being reviewed or has already been processed. Please contact support.",
              );
            }

            const updateResult = await tx.insurancePolicy.updateMany({
              where: {
                id: policy.id,
                investorProfile: {
                  userId,
                },
                status: policy.status,
              },
              data: {
                status: InsurancePolicyStatus.CANCELLED,
                cancelledAt: new Date(),
              },
            });

            if (updateResult.count !== 1) {
              throw new Error(
                "This policy has changed. Refresh the page and try again.",
              );
            }

            await tx.insurancePayment.updateMany({
              where: {
                insurancePolicyId: policy.id,
                status: InsurancePaymentStatus.INITIATED,
              },
              data: {
                status: InsurancePaymentStatus.CANCELLED,
              },
            });

            return {
              id: policy.id,
              policyNumber: policy.policyNumber,
              previousStatus: policy.status,
            };
          },
          {
            isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
          },
        );

        break;
      } catch (error) {
        const isSerializationConflict =
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2034";

        if (isSerializationConflict && attempt < MAX_TRANSACTION_ATTEMPTS) {
          continue;
        }

        throw error;
      }
    }

    if (!cancelledPolicy) {
      throw new Error("Unable to complete cancellation. Please try again.");
    }

    try {
      await logAuditEvent({
        actorUserId: userId,
        action: "insurance-policy.cancelled-by-customer",
        entityType: "InsurancePolicy",
        entityId: cancelledPolicy.id,
        description: `Customer cancelled insurance policy ${cancelledPolicy.policyNumber}.`,
        metadata: {
          policyNumber: cancelledPolicy.policyNumber,
          previousStatus: cancelledPolicy.previousStatus,
          newStatus: InsurancePolicyStatus.CANCELLED,
        },
      });
    } catch (auditError) {
      console.error("cancelInsurancePolicy audit error:", auditError);
    }

    revalidatePath("/account/dashboard/user/insurance");

    return {
      ok: true,
      message: "Your insurance policy has been cancelled.",
    };
  } catch (error) {
    console.error("cancelInsurancePolicy error:", error);

    return {
      ok: false,
      message: getFriendlyServerError(
        error,
        "Unable to cancel this insurance policy right now.",
      ),
    };
  }
}
