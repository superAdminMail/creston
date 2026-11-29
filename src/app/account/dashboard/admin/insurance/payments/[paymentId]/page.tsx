import { notFound } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { requireDashboardRoleAccess } from "@/lib/permissions/requireDashboardRoleAccess";

import type { InsurancePaymentDetailDTO } from "@/lib/types/insurance/insurance-payment-detail.dto";
import InsurancePaymentDetailsClient from "../_components/InsurancePaymentDetailsClient";

type PageProps = {
  params: Promise<{
    paymentId: string;
  }>;
};

export default async function InsurancePaymentDetailsPage({
  params,
}: PageProps) {
  await requireDashboardRoleAccess(["ADMIN", "SUPER_ADMIN"]);

  const { paymentId } = await params;

  if (!paymentId?.trim()) {
    notFound();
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

      paymentProvider: true,
      providerReference: true,

      paidAt: true,
      failedAt: true,
      refundedAt: true,
      failureReason: true,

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
          issuedAt: true,
          coverageStartsAt: true,
          coverageEndsAt: true,

          investmentOrderId: true,
          savingsAccountId: true,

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

  if (!payment) {
    notFound();
  }

  const serializedPayment: InsurancePaymentDetailDTO = {
    id: payment.id,
    reference: payment.reference,
    amount: payment.amount.toNumber(),
    currency: payment.currency,
    status: payment.status,

    paymentProvider: payment.paymentProvider,
    providerReference: payment.providerReference,

    paidAt: payment.paidAt?.toISOString() ?? null,
    failedAt: payment.failedAt?.toISOString() ?? null,
    refundedAt: payment.refundedAt?.toISOString() ?? null,
    failureReason: payment.failureReason,

    createdAt: payment.createdAt.toISOString(),
    updatedAt: payment.updatedAt.toISOString(),

    policy: {
      id: payment.insurancePolicy.id,
      policyNumber: payment.insurancePolicy.policyNumber,
      status: payment.insurancePolicy.status,

      premiumAmount: payment.insurancePolicy.premiumAmount.toNumber(),
      coverageAmount: payment.insurancePolicy.coverageAmount.toNumber(),
      currency: payment.insurancePolicy.currency,

      purchasedAt: payment.insurancePolicy.purchasedAt.toISOString(),
      issuedAt: payment.insurancePolicy.issuedAt?.toISOString() ?? null,
      coverageStartsAt:
        payment.insurancePolicy.coverageStartsAt?.toISOString() ?? null,
      coverageEndsAt:
        payment.insurancePolicy.coverageEndsAt?.toISOString() ?? null,

      customer: {
        name:
          payment.insurancePolicy.investorProfile.user.name ??
          "Unknown customer",
        email: payment.insurancePolicy.investorProfile.user.email,
      },

      plan: {
        name: payment.insurancePolicy.insurancePlan.name,
      },

      investmentOrderId: payment.insurancePolicy.investmentOrderId,
      savingsAccountId: payment.insurancePolicy.savingsAccountId,
    },
  };

  return <InsurancePaymentDetailsClient payment={serializedPayment} />;
}
