import { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { requireDashboardRoleAccess } from "@/lib/permissions/requireDashboardRoleAccess";
import type { InsurancePaymentReviewQueueItem } from "@/lib/types/insurance/insurance-payment-review-queue.dto";
import InsurancePaymentReviewQueueClient from "../_components/InsurancePaymentReviewQueueClient";

function getJsonObject(
  value: Prisma.JsonValue | null | undefined,
): Prisma.JsonObject {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Prisma.JsonObject;
  }

  return {};
}

function getJsonString(value: Prisma.JsonValue | undefined): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function isSubmittedProof(value: Prisma.JsonValue | undefined): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const proof = value as Prisma.JsonObject;

  return Boolean(
    getJsonString(proof.submittedAt) ||
    getJsonString(proof.receiptFileId) ||
    getJsonString(proof.transferReference) ||
    getJsonString(proof.depositorName) ||
    getJsonString(proof.depositorAccountName),
  );
}

export default async function InsurancePaymentReviewQueuePage() {
  await requireDashboardRoleAccess(["ADMIN", "SUPER_ADMIN"]);

  const payments = await prisma.insurancePayment.findMany({
    where: {
      metadata: {
        not: Prisma.DbNull,
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      reference: true,
      amount: true,
      currency: true,
      status: true,
      paymentProvider: true,
      providerReference: true,
      metadata: true,
      createdAt: true,
      updatedAt: true,

      insurancePolicy: {
        select: {
          id: true,
          policyNumber: true,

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
              name: true,
            },
          },
        },
      },
    },
  });

  const submittedPayments = payments.flatMap((payment) => {
    const metadata = getJsonObject(payment.metadata);
    const proof = metadata.paymentProof;

    if (!isSubmittedProof(proof)) {
      return [];
    }

    const proofData = getJsonObject(proof);

    return [
      {
        payment,
        proof: proofData,
      },
    ];
  });

  const receiptFileIds = Array.from(
    new Set(
      submittedPayments
        .map(({ proof }) => getJsonString(proof.receiptFileId))
        .filter((id): id is string => Boolean(id)),
    ),
  );

  const receiptAssets = receiptFileIds.length
    ? await prisma.fileAsset.findMany({
        where: {
          id: {
            in: receiptFileIds,
          },
        },
        select: {
          id: true,
          fileName: true,
          originalName: true,
        },
      })
    : [];

  const receiptNames = new Map(
    receiptAssets.map((asset) => [
      asset.id,
      asset.originalName || asset.fileName,
    ]),
  );

  const queueItems: InsurancePaymentReviewQueueItem[] = submittedPayments.map(
    ({ payment, proof }) => {
      const receiptFileId = getJsonString(proof.receiptFileId);
      const submittedAt =
        getJsonString(proof.submittedAt) ?? payment.updatedAt.toISOString();

      return {
        id: payment.id,
        reference: payment.reference,
        amount: payment.amount.toNumber(),
        currency: payment.currency,
        status: payment.status,
        paymentProvider: payment.paymentProvider,
        providerReference: payment.providerReference,
        submittedAt,
        depositorName: getJsonString(proof.depositorName),
        depositorAccountName: getJsonString(proof.depositorAccountName),
        transferReference: getJsonString(proof.transferReference),
        receiptFileName: receiptFileId
          ? (receiptNames.get(receiptFileId) ?? null)
          : null,
        customer: {
          name:
            payment.insurancePolicy.investorProfile.user.name ??
            "Unnamed client",
          email: payment.insurancePolicy.investorProfile.user.email,
        },
        policy: {
          id: payment.insurancePolicy.id,
          policyNumber: payment.insurancePolicy.policyNumber,
          planName: payment.insurancePolicy.insurancePlan.name,
        },
      };
    },
  );

  return <InsurancePaymentReviewQueueClient payments={queueItems} />;
}
