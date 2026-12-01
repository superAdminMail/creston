"use server";

import {
  InsurancePaymentStatus,
  InsurancePolicyStatus,
  PlatformPaymentMethodType,
  Prisma,
  UserRole,
} from "@/generated/prisma";

import { getCurrentUserId } from "@/lib/getCurrentUser";
import { prisma } from "@/lib/prisma";
import { upsertBankDepositSubmissionNotifications } from "@/lib/payments/bank/bankDepositSubmissionNotifications";

import type { PaymentProofSubmitInput } from "@/components/payments/SharedPaymentProofModal";
import type { CheckoutFundingMethodType } from "@/lib/types/payments/checkout.types";

type SubmitInsurancePaymentProofInput = PaymentProofSubmitInput & {
  insurancePolicyId: string;
  insurancePaymentId: string;
  platformPaymentMethodId: string | null;
  proofMode: CheckoutFundingMethodType;
};

type SubmitInsurancePaymentProofResult = {
  ok: boolean;
  message: string;
};

const activePaymentStatuses: InsurancePaymentStatus[] = [
  InsurancePaymentStatus.INITIATED,
  InsurancePaymentStatus.FAILED,
  InsurancePaymentStatus.CANCELLED,
];

function cleanValue(value: string | null | undefined): string | null {
  const cleaned = value?.trim();
  return cleaned ? cleaned : null;
}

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

export async function submitInsurancePaymentProof(
  input: SubmitInsurancePaymentProofInput,
): Promise<SubmitInsurancePaymentProofResult> {
  try {
    const userId = await getCurrentUserId();

    if (!userId) {
      return {
        ok: false,
        message: "Your session has expired. Please sign in again.",
      };
    }

    const insurancePolicyId = cleanValue(input.insurancePolicyId);
    const insurancePaymentId = cleanValue(input.insurancePaymentId);
    const platformPaymentMethodId = cleanValue(input.platformPaymentMethodId);

    if (!insurancePolicyId || !insurancePaymentId) {
      return {
        ok: false,
        message: "Invalid insurance payment request.",
      };
    }

    const transferReference = cleanValue(input.transferReference);
    const receiptFileId = cleanValue(input.receiptFileId);
    const depositorName = cleanValue(input.depositorName);
    const depositorAccountName = cleanValue(input.depositorAccountName);
    const depositorAccountNo = cleanValue(input.depositorAccountNo);
    const note = cleanValue(input.note);

    if (!transferReference && !receiptFileId) {
      return {
        ok: false,
        message: "Provide a payment reference or upload a payment receipt.",
      };
    }

    if (!Number.isFinite(input.claimedAmount) || input.claimedAmount <= 0) {
      return {
        ok: false,
        message: "Enter a valid payment amount.",
      };
    }

    const expectedPaymentMethodType =
      input.proofMode === "BANK_TRANSFER"
        ? PlatformPaymentMethodType.BANK_INFO
        : PlatformPaymentMethodType.WALLET_ADDRESS;

    if (!platformPaymentMethodId) {
      return {
        ok: false,
        message: "Select a valid payment method.",
      };
    }

    const [policy, payment, paymentMethod, receiptFile] = await Promise.all([
      prisma.insurancePolicy.findFirst({
        where: {
          id: insurancePolicyId,
          investorProfile: {
            userId,
          },
        },
        select: {
          id: true,
          status: true,
          premiumAmount: true,
          currency: true,
        },
      }),
      prisma.insurancePayment.findFirst({
        where: {
          id: insurancePaymentId,
          insurancePolicyId,
        },
        select: {
          id: true,
          amount: true,
          currency: true,
          status: true,
          metadata: true,
        },
      }),
      prisma.platformPaymentMethod.findFirst({
        where: {
          id: platformPaymentMethodId,
          isActive: true,
          type: expectedPaymentMethodType,
        },
        select: {
          id: true,
          currency: true,
        },
      }),
      receiptFileId
        ? prisma.fileAsset.findFirst({
            where: {
              id: receiptFileId,
              uploadedById: userId,
            },
            select: {
              id: true,
            },
          })
        : Promise.resolve(null),
    ]);

    if (!policy || !payment) {
      return {
        ok: false,
        message: "The insurance payment could not be found.",
      };
    }

    if (
      policy.status !== InsurancePolicyStatus.PENDING_PAYMENT &&
      policy.status !== InsurancePolicyStatus.PAYMENT_PROCESSING
    ) {
      return {
        ok: false,
        message: "This insurance policy is no longer awaiting payment.",
      };
    }

    if (!activePaymentStatuses.includes(payment.status)) {
      return {
        ok: false,
        message: "This payment has already been submitted or processed.",
      };
    }

    if (!paymentMethod) {
      return {
        ok: false,
        message: "The selected payment method is unavailable.",
      };
    }

    if (
      paymentMethod.currency &&
      paymentMethod.currency.toUpperCase() !== payment.currency.toUpperCase()
    ) {
      return {
        ok: false,
        message: "The selected payment method uses a different currency.",
      };
    }

    if (
      new Prisma.Decimal(input.claimedAmount)
        .toDecimalPlaces(2)
        .comparedTo(payment.amount) !== 0 ||
      payment.amount.comparedTo(policy.premiumAmount) !== 0
    ) {
      return {
        ok: false,
        message: "The submitted amount does not match the insurance premium.",
      };
    }

    if (receiptFileId && !receiptFile) {
      return {
        ok: false,
        message: "The uploaded receipt could not be verified.",
      };
    }

    const existingMetadata = getMetadataObject(payment.metadata);
    const submittedAt = new Date().toISOString();

    const submissionMetadata: Prisma.InputJsonObject = {
      ...(existingMetadata as Prisma.InputJsonObject),
      paymentProof: {
        proofMode: input.proofMode,
        platformPaymentMethodId,
        claimedAmount: input.claimedAmount,
        depositorName,
        depositorAccountName,
        depositorAccountNo,
        transferReference,
        receiptFileId,
        note,
        submittedAt,
        submittedByUserId: userId,
      },
    };

    const admins = await prisma.user.findMany({
      where: {
        isDeleted: false,
        role: {
          in: [UserRole.ADMIN, UserRole.SUPER_ADMIN],
        },
      },
      select: {
        id: true,
        role: true,
      },
    });

    await prisma.$transaction(
      async (tx) => {
        const updatedPayment = await tx.insurancePayment.updateMany({
          where: {
            id: payment.id,
            insurancePolicyId: policy.id,
            status: {
              in: activePaymentStatuses,
            },
          },
          data: {
            status: InsurancePaymentStatus.PENDING_REVIEW,
            paymentProvider:
              input.proofMode === "BANK_TRANSFER"
                ? "BANK_TRANSFER"
                : "CRYPTO_WALLET",
            metadata: submissionMetadata,
            failureReason: null,
            failedAt: null,
          },
        });

        if (updatedPayment.count !== 1) {
          throw new Error("PAYMENT_ALREADY_SUBMITTED");
        }

        const updatedPolicy = await tx.insurancePolicy.updateMany({
          where: {
            id: policy.id,
            status: {
              in: [
                InsurancePolicyStatus.PENDING_PAYMENT,
                InsurancePolicyStatus.PAYMENT_PROCESSING,
              ],
            },
          },
          data: {
            status: InsurancePolicyStatus.PAYMENT_PROCESSING,
          },
        });

        if (updatedPolicy.count !== 1) {
          throw new Error("INSURANCE_POLICY_STATUS_CHANGED");
        }

        await upsertBankDepositSubmissionNotifications(
          tx,
          admins.map((admin) => ({
            key: `insurance-payment-proof-submitted:${payment.id}:${admin.id}`,
            userId: admin.id,
            title: "Insurance Payment Proof Submitted",
            message: `A payment proof has been submitted for insurance policy ${policy.id} in ${payment.currency} and is awaiting review.`,
            link: `/account/dashboard/admin/insurance/payments/${payment.id}/review`,
            metadata: {
              kind: "INSURANCE_PAYMENT_PROOF_SUBMITTED",
              insurancePolicyId: policy.id,
              insurancePaymentId: payment.id,
              submittedByUserId: userId,
              claimedAmount: input.claimedAmount,
              currency: payment.currency,
              proofMode: input.proofMode,
              submittedAt,
              recipientRole: admin.role,
            },
          })),
        );
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );

    return {
      ok: true,
      message: "Your insurance payment proof has been submitted for review.",
    };
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "PAYMENT_ALREADY_SUBMITTED"
    ) {
      return {
        ok: false,
        message: "This payment has already been submitted for review.",
      };
    }

    if (
      error instanceof Error &&
      error.message === "INSURANCE_POLICY_STATUS_CHANGED"
    ) {
      return {
        ok: false,
        message:
          "This insurance policy has changed. Please refresh and try again.",
      };
    }

    console.error("Insurance payment proof submission failed:", error);

    return {
      ok: false,
      message: "We could not submit your payment proof. Please try again.",
    };
  }
}
