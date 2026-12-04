"use server";

import { revalidatePath } from "next/cache";

import {
  InsurancePaymentStatus,
  InsurancePolicyStatus,
  UserRole,
  Prisma,
} from "@/generated/prisma";

import { getCurrentUserId } from "@/lib/getCurrentUser";
import { prisma } from "@/lib/prisma";
import { createReviewNotification } from "@/lib/notifications/createReviewNotification";

type InsurancePaymentReviewDecision = "CONFIRM" | "REJECT";

type ReviewInsurancePaymentInput = {
  paymentId: string;
  decision: InsurancePaymentReviewDecision;
  note?: string;
};

type ReviewInsurancePaymentResult = {
  ok: boolean;
  message: string;
};

function getMetadataObject(
  metadata: Prisma.JsonValue | null,
): Prisma.JsonObject {
  if (
    metadata !== null &&
    typeof metadata === "object" &&
    !Array.isArray(metadata)
  ) {
    return metadata as Prisma.JsonObject;
  }

  return {};
}

export async function reviewInsurancePayment(
  input: ReviewInsurancePaymentInput,
): Promise<ReviewInsurancePaymentResult> {
  try {
    const actorUserId = await getCurrentUserId();

    if (!actorUserId) {
      return {
        ok: false,
        message: "Your session has expired. Please sign in again.",
      };
    }

    const admin = await prisma.user.findUnique({
      where: {
        id: actorUserId,
      },
      select: {
        role: true,
        isDeleted: true,
        isSuspended: true,
      },
    });

    if (!admin || admin.isDeleted || admin.isSuspended) {
      return {
        ok: false,
        message: "You are not authorized to perform this action.",
      };
    }

    if (admin.role !== UserRole.ADMIN && admin.role !== UserRole.SUPER_ADMIN) {
      return {
        ok: false,
        message: "You are not authorized to perform this action.",
      };
    }

    const paymentId = input.paymentId.trim();
    const note = input.note?.trim() || null;

    if (!paymentId) {
      return {
        ok: false,
        message: "Invalid insurance payment reference.",
      };
    }

    if (input.decision !== "CONFIRM" && input.decision !== "REJECT") {
      return {
        ok: false,
        message: "Invalid review decision.",
      };
    }

    if (input.decision === "REJECT" && !note) {
      return {
        ok: false,
        message: "A rejection reason is required.",
      };
    }

    const payment = await prisma.insurancePayment.findUnique({
      where: {
        id: paymentId,
      },
      select: {
        id: true,
        reference: true,
        amount: true,
        currency: true,
        status: true,
        metadata: true,
        insurancePolicyId: true,
        insurancePolicy: {
          select: {
            id: true,
            policyNumber: true,
            status: true,
            investorProfile: {
              select: {
                userId: true,
              },
            },
          },
        },
      },
    });

    if (!payment) {
      return {
        ok: false,
        message: "Insurance payment not found.",
      };
    }

    if (payment.status !== InsurancePaymentStatus.PENDING_REVIEW) {
      return {
        ok: false,
        message: "This payment has already been reviewed or processed.",
      };
    }

    if (
      payment.insurancePolicy.status !==
        InsurancePolicyStatus.PAYMENT_PROCESSING &&
      payment.insurancePolicy.status !== InsurancePolicyStatus.PENDING_PAYMENT
    ) {
      return {
        ok: false,
        message: "This policy is not awaiting payment review.",
      };
    }

    const now = new Date();
    const approved = input.decision === "CONFIRM";

    const metadata = getMetadataObject(payment.metadata);

    const updatedMetadata: Prisma.InputJsonObject = {
      ...metadata,
      review: {
        decision: input.decision,
        note,
        reviewedByUserId: actorUserId,
        reviewedAt: now.toISOString(),
      },
    };

    await prisma.$transaction(async (tx) => {
      const paymentUpdate = await tx.insurancePayment.updateMany({
        where: {
          id: payment.id,
          insurancePolicyId: payment.insurancePolicyId,
          status: InsurancePaymentStatus.PENDING_REVIEW,
        },
        data: {
          status: approved
            ? InsurancePaymentStatus.SUCCEEDED
            : InsurancePaymentStatus.FAILED,
          paidAt: approved ? now : null,
          failedAt: approved ? null : now,
          failureReason: approved ? null : note,
          metadata: updatedMetadata,
        },
      });

      if (paymentUpdate.count !== 1) {
        throw new Error("INSURANCE_PAYMENT_ALREADY_REVIEWED");
      }

      const policyUpdate = await tx.insurancePolicy.updateMany({
        where: {
          id: payment.insurancePolicyId,
          status: {
            in: [
              InsurancePolicyStatus.PENDING_PAYMENT,
              InsurancePolicyStatus.PAYMENT_PROCESSING,
            ],
          },
        },
        data: {
          status: approved
            ? InsurancePolicyStatus.PENDING_ISSUANCE
            : InsurancePolicyStatus.PAYMENT_FAILED,
        },
      });

      if (policyUpdate.count !== 1) {
        throw new Error("INSURANCE_POLICY_STATUS_CHANGED");
      }

      await createReviewNotification({
        tx,
        userId: payment.insurancePolicy.investorProfile.userId,
        key: `insurance-payment-review:${payment.id}:${input.decision}`,
        title: approved
          ? "Insurance payment approval confirmed"
          : "Insurance payment rejected",
        message: approved
          ? "Your insurance premium payment has been approved. Your policy is now awaiting issuance."
          : `Your insurance premium payment was rejected by the admin team. Reason: ${note}`,
        link: "/account/dashboard/user/insurance",
        metadata: {
          paymentId: payment.id,
          paymentReference: payment.reference,
          insurancePolicyId: payment.insurancePolicyId,
          policyNumber: payment.insurancePolicy.policyNumber,
          decision: input.decision,
          amount: payment.amount.toString(),
          currency: payment.currency,
          rejectionReason: approved ? null : note,
          reviewedByUserId: actorUserId,
          dashboardNoticeKind: approved
            ? "INSURANCE_PAYMENT_APPROVED"
            : "INSURANCE_PAYMENT_REJECTED",
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId,
          action: approved
            ? "INSURANCE_PAYMENT_CONFIRMED"
            : "INSURANCE_PAYMENT_REJECTED",
          entityType: "INSURANCE_PAYMENT",
          entityId: payment.id,
          description: approved
            ? `Insurance payment ${payment.reference} confirmed. Policy ${payment.insurancePolicy.policyNumber} is pending issuance.`
            : `Insurance payment ${payment.reference} rejected. Policy ${payment.insurancePolicy.policyNumber} marked as payment failed.`,
          metadata: {
            paymentReference: payment.reference,
            policyId: payment.insurancePolicyId,
            policyNumber: payment.insurancePolicy.policyNumber,
            amount: payment.amount.toString(),
            currency: payment.currency,
            decision: input.decision,
            note,
          },
        },
      });
    });

    revalidatePath("/account/dashboard/admin/insurance");
    revalidatePath("/account/dashboard/admin/insurance/payments");
    revalidatePath("/account/dashboard/admin/insurance/payments/review");
    revalidatePath(
      `/account/dashboard/admin/insurance/payments/review/${paymentId}`,
    );
    revalidatePath(`/account/dashboard/admin/insurance/payments/${paymentId}`);
    revalidatePath("/account/dashboard/user/insurance");

    return {
      ok: true,
      message: approved
        ? "Payment confirmed. The policy is now awaiting issuance."
        : "Payment rejected. The policy has been marked as payment failed.",
    };
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "INSURANCE_PAYMENT_ALREADY_REVIEWED"
    ) {
      return {
        ok: false,
        message: "This payment has already been reviewed.",
      };
    }

    if (
      error instanceof Error &&
      error.message === "INSURANCE_POLICY_STATUS_CHANGED"
    ) {
      return {
        ok: false,
        message: "The policy status changed. Refresh and try again.",
      };
    }

    console.error("Insurance payment review failed:", error);

    return {
      ok: false,
      message: "We could not complete the payment review.",
    };
  }
}
