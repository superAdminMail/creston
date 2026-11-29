import { InsurancePaymentStatus } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { requireDashboardRoleAccess } from "@/lib/permissions/requireDashboardRoleAccess";

import type {
  InsurancePaymentDirectoryItemDTO,
  InsurancePaymentDirectoryStatsDTO,
} from "@/lib/types/insurance/insurance-payment.dto";
import { InsurancePaymentsClient } from "./_components/InsurancePaymentsClient";

const PAYMENT_STATUSES = [
  InsurancePaymentStatus.INITIATED,
  InsurancePaymentStatus.PENDING_REVIEW,
  InsurancePaymentStatus.PROCESSING,
  InsurancePaymentStatus.SUCCEEDED,
  InsurancePaymentStatus.FAILED,
  InsurancePaymentStatus.CANCELLED,
  InsurancePaymentStatus.REFUNDED,
  InsurancePaymentStatus.PARTIALLY_REFUNDED,
] as const;

export default async function InsurancePaymentsPage() {
  await requireDashboardRoleAccess(["ADMIN", "SUPER_ADMIN"]);

  const [payments, paymentGroups] = await Promise.all([
    prisma.insurancePayment.findMany({
      orderBy: {
        createdAt: "desc",
      },
      take: 100,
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

        insurancePolicy: {
          select: {
            id: true,
            policyNumber: true,
            status: true,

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
    }),

    prisma.insurancePayment.groupBy({
      by: ["status"],
      _count: {
        _all: true,
      },
    }),
  ]);

  const groupedStats = Object.fromEntries(
    paymentGroups.map((group) => [group.status, group._count._all]),
  ) as Partial<Record<InsurancePaymentStatus, number>>;

  const stats: InsurancePaymentDirectoryStatsDTO = {
    total: PAYMENT_STATUSES.reduce(
      (total, status) => total + (groupedStats[status] ?? 0),
      0,
    ),
    initiated: groupedStats[InsurancePaymentStatus.INITIATED] ?? 0,
    pendingReview: groupedStats[InsurancePaymentStatus.PENDING_REVIEW] ?? 0,
    processing: groupedStats[InsurancePaymentStatus.PROCESSING] ?? 0,
    succeeded: groupedStats[InsurancePaymentStatus.SUCCEEDED] ?? 0,
    failed: groupedStats[InsurancePaymentStatus.FAILED] ?? 0,
    cancelled: groupedStats[InsurancePaymentStatus.CANCELLED] ?? 0,
    refunded: groupedStats[InsurancePaymentStatus.REFUNDED] ?? 0,
    partiallyRefunded:
      groupedStats[InsurancePaymentStatus.PARTIALLY_REFUNDED] ?? 0,
  };

  const serializedPayments: InsurancePaymentDirectoryItemDTO[] = payments.map(
    (payment) => ({
      id: payment.id,
      reference: payment.reference,
      amount: Number(payment.amount),
      currency: payment.currency,
      status: payment.status,

      paymentProvider: payment.paymentProvider,
      providerReference: payment.providerReference,

      paidAt: payment.paidAt?.toISOString() ?? null,
      failedAt: payment.failedAt?.toISOString() ?? null,
      refundedAt: payment.refundedAt?.toISOString() ?? null,
      failureReason: payment.failureReason,

      createdAt: payment.createdAt.toISOString(),

      policy: {
        id: payment.insurancePolicy.id,
        policyNumber: payment.insurancePolicy.policyNumber,
        status: payment.insurancePolicy.status,

        customer: {
          name:
            payment.insurancePolicy.investorProfile.user.name ??
            "Unknown customer",
          email: payment.insurancePolicy.investorProfile.user.email,
        },

        plan: {
          name: payment.insurancePolicy.insurancePlan.name,
        },
      },
    }),
  );

  return (
    <InsurancePaymentsClient payments={serializedPayments} stats={stats} />
  );
}
