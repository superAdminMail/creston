"use server";

import { revalidatePath } from "next/cache";

import { InsuranceClaimStatus } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { logAuditEvent } from "@/lib/audit/logAuditEvent";
import { getFriendlyServerError } from "@/lib/forms/actionState";
import { requireDashboardRoleAccess } from "@/lib/permissions/requireDashboardRoleAccess";

import { insuranceClaimSettlementSchema } from "@/lib/zodValidations/insuranceClaimSettlement";

export type SettleInsuranceClaimActionState = {
  status: "idle" | "success" | "error";
  message: string;
};

const initialError = (message: string): SettleInsuranceClaimActionState => ({
  status: "error",
  message,
});

export async function settleInsuranceClaimAction(
  _prevState: SettleInsuranceClaimActionState,
  formData: FormData,
): Promise<SettleInsuranceClaimActionState> {
  try {
    const access = await requireDashboardRoleAccess(["ADMIN", "SUPER_ADMIN"]);

    const parsed = insuranceClaimSettlementSchema.safeParse({
      claimId: formData.get("claimId"),
      settlementReference: formData.get("settlementReference"),
      settledAmount: formData.get("settledAmount"),
    });

    if (!parsed.success) {
      return initialError(
        parsed.error.issues[0]?.message ??
          "Please check the settlement information.",
      );
    }

    const { claimId, settlementReference, settledAmount } = parsed.data;

    const claim = await prisma.insuranceClaim.findUnique({
      where: {
        id: claimId,
      },
      select: {
        id: true,
        claimReference: true,
        status: true,
        approvedAmount: true,
        settledAmount: true,
        settledAt: true,
        settlementReference: true,
      },
    });

    if (!claim) {
      return initialError("Insurance claim was not found.");
    }

    if (claim.status !== InsuranceClaimStatus.APPROVED) {
      return initialError("Only approved claims can be settled.");
    }

    if (claim.approvedAmount === null) {
      return initialError("This claim has no approved amount recorded.");
    }

    if (
      claim.settledAt ||
      claim.settledAmount !== null ||
      claim.settlementReference !== null
    ) {
      return initialError("This claim already has a settlement record.");
    }

    const approvedAmount = Number(claim.approvedAmount);
    const settlementAmount = Number(settledAmount);

    if (
      !Number.isFinite(approvedAmount) ||
      !Number.isFinite(settlementAmount) ||
      settlementAmount <= 0
    ) {
      return initialError("Invalid settlement amount.");
    }

    if (settlementAmount.toFixed(2) !== approvedAmount.toFixed(2)) {
      return initialError(
        "The settlement amount must match the approved claim amount.",
      );
    }

    const settledAt = new Date();

    const result = await prisma.insuranceClaim.updateMany({
      where: {
        id: claim.id,
        status: InsuranceClaimStatus.APPROVED,
        settledAt: null,
        settledAmount: null,
        settlementReference: null,
        approvedAmount: claim.approvedAmount,
      },
      data: {
        status: InsuranceClaimStatus.SETTLED,
        settledAmount: settlementAmount,
        settlementReference,
        settledAt,
      },
    });

    if (result.count === 0) {
      return initialError(
        "This claim has already been updated. Refresh and try again.",
      );
    }

    await logAuditEvent({
      actorUserId: access.userId,
      action: "insurance-claim.settled",
      entityType: "InsuranceClaim",
      entityId: claim.id,
      description: `Settled insurance claim "${claim.claimReference}".`,
      metadata: {
        claimReference: claim.claimReference,
        previousStatus: InsuranceClaimStatus.APPROVED,
        newStatus: InsuranceClaimStatus.SETTLED,
        approvedAmount,
        settledAmount: settlementAmount,
        settlementReference,
        settledAt: settledAt.toISOString(),
      },
    });

    revalidatePath("/account/dashboard/admin/insurance/claims");
    revalidatePath(`/account/dashboard/admin/insurance/claims/${claim.id}`);
    revalidatePath("/account/dashboard/admin/insurance");

    return {
      status: "success",
      message: `Claim ${claim.claimReference} has been marked as settled.`,
    };
  } catch (error) {
    console.error("Settle insurance claim error:", error);

    return initialError(getFriendlyServerError(error));
  }
}
