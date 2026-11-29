"use server";

import { revalidatePath } from "next/cache";

import {
  InsurancePaymentStatus,
  InsurancePolicyStatus,
} from "@/generated/prisma";

import type { Prisma } from "@/generated/prisma";

import { prisma } from "@/lib/prisma";
import { requireDashboardRoleAccess } from "@/lib/permissions/requireDashboardRoleAccess";
import { logAuditEvent } from "@/lib/audit/logAuditEvent";

export type UpdateInsurancePolicyStatusActionState = {
  status: "idle" | "success" | "error";
  message: string;
};

type ActionablePolicyStatus = "DECLINED" | "CANCELLED";

const initialError = (
  message: string,
): UpdateInsurancePolicyStatusActionState => ({
  status: "error",
  message,
});

function getMetadataObject(
  metadata: Prisma.JsonValue | null,
): Prisma.JsonObject {
  if (metadata && typeof metadata === "object" && !Array.isArray(metadata)) {
    return metadata as Prisma.JsonObject;
  }

  return {};
}

export async function updateInsurancePolicyStatusAction(
  _prevState: UpdateInsurancePolicyStatusActionState,
  formData: FormData,
): Promise<UpdateInsurancePolicyStatusActionState> {
  try {
    const access = await requireDashboardRoleAccess(["ADMIN", "SUPER_ADMIN"]);

    const policyId = String(formData.get("policyId") ?? "").trim();
    const requestedStatus = String(formData.get("status") ?? "").trim();
    const decisionReason = String(formData.get("decisionReason") ?? "").trim();

    if (!policyId) {
      return initialError("Insurance policy ID is required.");
    }

    const allowedStatuses: ActionablePolicyStatus[] = ["DECLINED", "CANCELLED"];

    if (!allowedStatuses.some((status) => status === requestedStatus)) {
      return initialError("Invalid policy status transition.");
    }

    const targetStatus = requestedStatus as ActionablePolicyStatus;

    if (!decisionReason) {
      return initialError(
        "A reason is required when declining or cancelling a policy.",
      );
    }

    if (decisionReason.length > 1000) {
      return initialError(
        "The decision reason cannot exceed 1,000 characters.",
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const policy = await tx.insurancePolicy.findUnique({
        where: { id: policyId },
        include: {
          payments: {
            select: {
              id: true,
              status: true,
            },
          },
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
        },
      });

      if (!policy) {
        throw new Error("Insurance policy was not found.");
      }

      const isUnpaidPolicy =
        policy.status === InsurancePolicyStatus.PENDING_PAYMENT ||
        policy.status === InsurancePolicyStatus.PAYMENT_FAILED;

      const isActiveCancellation =
        targetStatus === "CANCELLED" &&
        policy.status === InsurancePolicyStatus.ACTIVE;

      if (targetStatus === "DECLINED" && !isUnpaidPolicy) {
        throw new Error("Only eligible unpaid policies can be declined.");
      }

      if (
        targetStatus === "CANCELLED" &&
        !isUnpaidPolicy &&
        !isActiveCancellation
      ) {
        throw new Error(
          "Only eligible unpaid or active policies can be cancelled. Paid policies awaiting issuance must be resolved through their designated workflow.",
        );
      }

      if (isUnpaidPolicy) {
        const blockingPaymentStatuses: InsurancePaymentStatus[] = [
          InsurancePaymentStatus.SUCCEEDED,
          InsurancePaymentStatus.PENDING_REVIEW,
          InsurancePaymentStatus.PROCESSING,
          InsurancePaymentStatus.REFUNDED,
          InsurancePaymentStatus.PARTIALLY_REFUNDED,
        ];

        const paymentBlocksDecision = policy.payments.some((payment) =>
          blockingPaymentStatuses.includes(payment.status),
        );

        if (paymentBlocksDecision) {
          throw new Error(
            "This purchase has a payment that must be reconciled before it can be declined or cancelled.",
          );
        }
      }

      if (
        policy.status === InsurancePolicyStatus.EXPIRED ||
        policy.status === InsurancePolicyStatus.DECLINED ||
        policy.status === InsurancePolicyStatus.CANCELLED
      ) {
        throw new Error(
          "This policy is already in a final state and cannot be modified.",
        );
      }

      const metadata = getMetadataObject(policy.metadata);
      const decidedAt = new Date();

      const updateData: Prisma.InsurancePolicyUpdateManyMutationInput = {
        status:
          targetStatus === "DECLINED"
            ? InsurancePolicyStatus.DECLINED
            : InsurancePolicyStatus.CANCELLED,
        metadata: {
          ...metadata,
          decision: {
            status: targetStatus,
            reason: decisionReason,
            decidedBy: access.userId,
            decidedAt: decidedAt.toISOString(),
          },
        },
      };

      if (targetStatus === "CANCELLED") {
        updateData.cancelledAt = decidedAt;
      }

      const updated = await tx.insurancePolicy.updateMany({
        where: {
          id: policy.id,
          status: policy.status,
        },
        data: updateData,
      });

      if (updated.count !== 1) {
        throw new Error(
          "The policy status has changed. Refresh and try again.",
        );
      }

      await logAuditEvent({
        actorUserId: access.userId,
        action: `insurance-policy.${targetStatus.toLowerCase()}`,
        entityType: "InsurancePolicy",
        entityId: policy.id,
        description: `${targetStatus === "DECLINED" ? "Declined" : "Cancelled"} insurance policy "${policy.policyNumber}".`,
        metadata: {
          policyNumber: policy.policyNumber,
          previousStatus: policy.status,
          newStatus: targetStatus,
          decisionReason,
        },
        db: tx,
      });

      const notificationDetails: Record<
        ActionablePolicyStatus,
        {
          type: string;
          title: string;
          message: string;
        }
      > = {
        DECLINED: {
          type: "INSURANCE_POLICY_DECLINED",
          title: "Insurance policy declined",
          message: `Your ${policy.insurancePlan.name} insurance policy could not be approved. Reason: ${decisionReason}`,
        },
        CANCELLED: {
          type: "INSURANCE_POLICY_CANCELLED",
          title: "Insurance policy cancelled",
          message: `Your ${policy.insurancePlan.name} insurance policy has been cancelled. Reason: ${decisionReason}`,
        },
      };

      const notification = notificationDetails[targetStatus];

      const notificationKey = `insurance-policy-${targetStatus.toLowerCase()}:${policy.id}`;

      await tx.notification.upsert({
        where: {
          key: notificationKey,
        },
        create: {
          userId: policy.investorProfile.userId,
          type: notification.type,
          key: notificationKey,
          title: notification.title,
          message: notification.message,
          link: "/account/dashboard/user/insurance",
          metadata: {
            insurancePolicyId: policy.id,
            policyNumber: policy.policyNumber,
            insurancePlanName: policy.insurancePlan.name,
            status: targetStatus,
            decisionReason,
          },
        },
        update: {
          title: notification.title,
          message: notification.message,
          link: "/account/dashboard/user/insurance",
          read: false,
          metadata: {
            insurancePolicyId: policy.id,
            policyNumber: policy.policyNumber,
            insurancePlanName: policy.insurancePlan.name,
            status: targetStatus,
            decisionReason,
          },
        },
      });

      return {
        id: policy.id,
        policyNumber: policy.policyNumber,
        status: targetStatus,
      };
    });

    revalidatePath("/account/dashboard/admin/insurance/policies");
    revalidatePath(`/account/dashboard/admin/insurance/policies/${result.id}`);
    revalidatePath("/account/dashboard/admin/insurance");
    revalidatePath("/account/dashboard/user/insurance");
    revalidatePath("/account/dashboard/notifications");

    return {
      status: "success",
      message:
        result.status === "DECLINED"
          ? `Policy ${result.policyNumber} has been declined successfully.`
          : `Policy ${result.policyNumber} has been cancelled successfully.`,
    };
  } catch (error) {
    console.error("Update insurance policy status error:", error);

    return initialError(
      error instanceof Error
        ? error.message
        : "Unable to update the insurance policy. Please try again.",
    );
  }
}
