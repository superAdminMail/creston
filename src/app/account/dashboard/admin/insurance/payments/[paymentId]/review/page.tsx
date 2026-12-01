import { notFound } from "next/navigation";

import { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { requireDashboardRoleAccess } from "@/lib/permissions/requireDashboardRoleAccess";
import type { InsurancePaymentReviewDetail } from "@/lib/types/payments/insurancePaymentReviewDetail.types";
import InsurancePaymentReviewClient from "../../_components/InsurancePaymentReviewClient";

type PageProps = {
  params: Promise<{
    paymentId: string;
  }>;
};

function getJsonObject(
  value: Prisma.JsonValue | null | undefined,
): Prisma.JsonObject {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Prisma.JsonObject;
  }

  return {};
}

function getJsonString(value: Prisma.JsonValue | undefined): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function getJsonNumber(value: Prisma.JsonValue | undefined): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

export default async function InsurancePaymentReviewPage({
  params,
}: PageProps) {
  await requireDashboardRoleAccess(["ADMIN", "SUPER_ADMIN"]);

  const { paymentId } = await params;

  if (!paymentId?.trim()) {
    notFound();
  }

  const payment = await prisma.insurancePayment.findUnique({
    where: { id: paymentId },
    select: {
      id: true,
      reference: true,
      amount: true,
      currency: true,
      status: true,
      paidAt: true,
      failedAt: true,
      failureReason: true,
      metadata: true,
      createdAt: true,
      updatedAt: true,
      insurancePolicy: {
        select: {
          id: true,
          policyNumber: true,
          status: true,
          premiumAmount: true,
          coverageAmount: true,
          currency: true,
          purchasedAt: true,
          coverageStartsAt: true,
          coverageEndsAt: true,
          investmentOrderId: true,
          savingsAccountId: true,
          investorProfile: {
            select: {
              id: true,
              phoneNumber: true,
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
        },
      },
    },
  });

  if (!payment) {
    notFound();
  }

  const metadata = getJsonObject(payment.metadata);
  const proof = getJsonObject(metadata.paymentProof);
  const receiptFileId = getJsonString(proof.receiptFileId);

  const receiptAsset = receiptFileId
    ? await prisma.fileAsset.findUnique({
        where: { id: receiptFileId },
        select: {
          id: true,
          fileName: true,
          originalName: true,
          mimeType: true,
          sizeBytes: true,
          url: true,
          visibility: true,
        },
      })
    : null;

  const investmentOrder = payment.insurancePolicy.investmentOrder;
  const savingsAccount = payment.insurancePolicy.savingsAccount;

  const insuredProduct: InsurancePaymentReviewDetail["policy"]["insuredProduct"] =
    investmentOrder
      ? {
          type: "INVESTMENT",
          id: investmentOrder.id,
          name: investmentOrder.investmentPlan.name,
        }
      : savingsAccount
        ? {
            type: "SAVINGS",
            id: savingsAccount.id,
            name: savingsAccount.name || savingsAccount.savingsProduct.name,
          }
        : {
            type: "UNKNOWN",
            id: null,
            name: "Product details unavailable",
          };

  const reviewDetail: InsurancePaymentReviewDetail = {
    id: payment.id,
    reference: payment.reference,
    paymentStatus: payment.status,
    policyStatus: payment.insurancePolicy.status,
    amount: payment.amount.toNumber(),
    currency: payment.currency,
    createdAt: payment.createdAt.toISOString(),
    updatedAt: payment.updatedAt.toISOString(),
    paidAt: payment.paidAt?.toISOString() ?? null,
    failureReason: payment.failureReason,
    proof: {
      proofMode: getJsonString(proof.proofMode),
      claimedAmount: getJsonNumber(proof.claimedAmount),
      depositorName: getJsonString(proof.depositorName),
      depositorAccountName: getJsonString(proof.depositorAccountName),
      depositorAccountNo: getJsonString(proof.depositorAccountNo),
      transferReference: getJsonString(proof.transferReference),
      note: getJsonString(proof.note),
      submittedAt: getJsonString(proof.submittedAt),
      submittedByUserId: getJsonString(proof.submittedByUserId),
    },
    receipt:
      receiptAsset && receiptAsset.visibility === "PUBLIC"
        ? {
            id: receiptAsset.id,
            fileName: receiptAsset.fileName,
            originalName: receiptAsset.originalName,
            mimeType: receiptAsset.mimeType,
            url: receiptAsset.url,
            sizeBytes: receiptAsset.sizeBytes
              ? Number(receiptAsset.sizeBytes)
              : null,
          }
        : receiptAsset
          ? {
              id: receiptAsset.id,
              fileName: receiptAsset.fileName,
              originalName: receiptAsset.originalName,
              mimeType: receiptAsset.mimeType,
              url: null,
              sizeBytes: receiptAsset.sizeBytes
                ? Number(receiptAsset.sizeBytes)
                : null,
            }
          : null,
    policy: {
      id: payment.insurancePolicy.id,
      policyNumber: payment.insurancePolicy.policyNumber,
      status: payment.insurancePolicy.status,
      premiumAmount: payment.insurancePolicy.premiumAmount.toNumber(),
      coverageAmount: payment.insurancePolicy.coverageAmount.toNumber(),
      currency: payment.insurancePolicy.currency,
      purchasedAt: payment.insurancePolicy.purchasedAt.toISOString(),
      coverageStartsAt:
        payment.insurancePolicy.coverageStartsAt?.toISOString() ?? null,
      coverageEndsAt:
        payment.insurancePolicy.coverageEndsAt?.toISOString() ?? null,
      planName: payment.insurancePolicy.insurancePlan.name,
      investor: {
        id: payment.insurancePolicy.investorProfile.id,
        name: payment.insurancePolicy.investorProfile.user.name,
        email: payment.insurancePolicy.investorProfile.user.email,
        phoneNumber: payment.insurancePolicy.investorProfile.phoneNumber,
      },
      insuredProduct,
    },
  };

  return <InsurancePaymentReviewClient payment={reviewDetail} />;
}
