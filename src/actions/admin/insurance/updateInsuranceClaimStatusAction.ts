"use server";

import { revalidatePath } from "next/cache";

import { InsuranceClaimStatus } from "@/generated/prisma";

import { prisma } from "@/lib/prisma";
import { logAuditEvent } from "@/lib/audit/logAuditEvent";
import { requireDashboardRoleAccess } from "@/lib/permissions/requireDashboardRoleAccess";
import { getFriendlyServerError } from "@/lib/forms/actionState";

import { insuranceClaimReviewSchema } from "@/lib/zodValidations/insuranceClaim";

export type UpdateInsuranceClaimStatusActionState = {
  status: "idle" | "success" | "error";
  message: string;
};

const initialError = (
  message: string,
): UpdateInsuranceClaimStatusActionState => ({
  status: "error",
  message,
});

export async function updateInsuranceClaimStatusAction(
  _prevState: UpdateInsuranceClaimStatusActionState,
  formData: FormData,
): Promise<UpdateInsuranceClaimStatusActionState> {
  try {
    const access = await requireDashboardRoleAccess(["ADMIN", "SUPER_ADMIN"]);

    const parsed = insuranceClaimReviewSchema.safeParse({
      claimId: formData.get("claimId"),
      status: formData.get("status"),
      approvedAmount: formData.get("approvedAmount"),
      decisionReason: formData.get("decisionReason"),
    });

    if (!parsed.success) {
      return initialError(
        parsed.error.issues[0]?.message ??
          "Please check the claim review information.",
      );
    }

    const {
      claimId,
      status: requestedStatus,
      approvedAmount,
      decisionReason,
    } = parsed.data;

    const claim = await prisma.insuranceClaim.findUnique({
      where: { id: claimId },
      select: {
        id: true,
        claimReference: true,
        status: true,
        requestedAmount: true,
        approvedAmount: true,
        decisionReason: true,
        reviewedAt: true,
        resolvedAt: true,
        insurancePolicy: {
          select: {
            id: true,
            status: true,
            coverageAmount: true,
            currency: true,
          },
        },
      },
    });

    if (!claim) {
      return initialError("Insurance claim was not found.");
    }

    const reviewableStatuses: InsuranceClaimStatus[] = [
      InsuranceClaimStatus.SUBMITTED,
      InsuranceClaimStatus.UNDER_REVIEW,
      InsuranceClaimStatus.ADDITIONAL_INFORMATION_REQUIRED,
    ];

    if (!reviewableStatuses.includes(claim.status)) {
      return initialError(
        "This claim has already reached a final status and cannot be reviewed.",
      );
    }

    const targetStatus = requestedStatus as InsuranceClaimStatus;

    if (
      targetStatus === InsuranceClaimStatus.UNDER_REVIEW &&
      claim.status !== InsuranceClaimStatus.SUBMITTED
    ) {
      return initialError("Only submitted claims can be moved into review.");
    }

    if (
      targetStatus === InsuranceClaimStatus.ADDITIONAL_INFORMATION_REQUIRED &&
      claim.status === InsuranceClaimStatus.ADDITIONAL_INFORMATION_REQUIRED
    ) {
      return initialError(
        "This claim is already awaiting additional information.",
      );
    }

    if (
      targetStatus === InsuranceClaimStatus.APPROVED ||
      targetStatus === InsuranceClaimStatus.REJECTED
    ) {
      if (claim.insurancePolicy.status !== "ACTIVE") {
        return initialError(
          "The associated insurance policy must be active before a claim can be approved or rejected.",
        );
      }
    }

    const updateData: {
      status: InsuranceClaimStatus;
      reviewedAt?: Date;
      resolvedAt?: Date | null;
      approvedAmount?: number;
      decisionReason?: string | null;
    } = {
      status: targetStatus,
      reviewedAt: claim.reviewedAt ?? new Date(),
    };

    if (targetStatus === InsuranceClaimStatus.ADDITIONAL_INFORMATION_REQUIRED) {
      updateData.decisionReason = decisionReason;
      updateData.resolvedAt = null;
    }

    if (targetStatus === InsuranceClaimStatus.UNDER_REVIEW) {
      updateData.resolvedAt = null;
    }

    if (targetStatus === InsuranceClaimStatus.APPROVED) {
      const amount = Number(approvedAmount);

      if (!Number.isFinite(amount) || amount <= 0) {
        return initialError("A valid approved amount is required.");
      }

      if (claim.requestedAmount === null) {
        return initialError(
          "The claim has no requested amount. It cannot be approved until the requested amount is recorded.",
        );
      }

      const requestedAmount = Number(claim.requestedAmount);
      const coverageAmount = Number(claim.insurancePolicy.coverageAmount);

      if (amount > requestedAmount) {
        return initialError(
          "The approved amount cannot exceed the requested claim amount.",
        );
      }

      if (amount > coverageAmount) {
        return initialError(
          "The approved amount cannot exceed the policy coverage amount.",
        );
      }

      updateData.approvedAmount = amount;
      updateData.decisionReason = decisionReason;
      updateData.resolvedAt = new Date();
    }

    if (targetStatus === InsuranceClaimStatus.REJECTED) {
      updateData.decisionReason = decisionReason;
      updateData.resolvedAt = new Date();
    }

    const result = await prisma.insuranceClaim.updateMany({
      where: {
        id: claim.id,
        status: claim.status,
      },
      data: updateData,
    });

    if (result.count === 0) {
      return initialError(
        "This claim has been updated by another administrator. Refresh and try again.",
      );
    }

    await logAuditEvent({
      actorUserId: access.userId,
      action: "insurance-claim.status-updated",
      entityType: "InsuranceClaim",
      entityId: claim.id,
      description: `Updated insurance claim "${claim.claimReference}" from ${claim.status} to ${targetStatus}.`,
      metadata: {
        claimReference: claim.claimReference,
        previousStatus: claim.status,
        newStatus: targetStatus,
        previousApprovedAmount:
          claim.approvedAmount === null ? null : Number(claim.approvedAmount),
        approvedAmount:
          targetStatus === InsuranceClaimStatus.APPROVED
            ? Number(approvedAmount)
            : null,
        decisionReason: decisionReason || null,
      },
    });

    revalidatePath("/account/dashboard/admin/insurance/claims");

    revalidatePath(`/account/dashboard/admin/insurance/claims/${claim.id}`);

    revalidatePath("/account/dashboard/admin/insurance");

    return {
      status: "success",
      message: `Claim ${claim.claimReference} updated successfully.`,
    };
  } catch (error) {
    console.error("Update insurance claim status error:", error);

    return initialError(getFriendlyServerError(error));
  }
}
