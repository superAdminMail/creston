"use server";

import { revalidatePath } from "next/cache";
import {
  InsurancePolicyStatus,
  InsuranceProductType,
} from "@/generated/prisma";
import { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/getCurrentUser";
import { randomBytes, randomUUID } from "node:crypto";
import { calculateInsurancePricing } from "@/lib/services/insurance/insurancePricingEngine";

type PurchaseInsurancePolicyInput = {
  productType: InsuranceProductType;
  productId: string;
  planId: string;
  acceptedTermsVersion: string | null;
  termsAccepted: boolean;
};

type PurchaseInsurancePolicyResult =
  | {
      success: true;
      checkoutUrl: string;
      policyId: string;
    }
  | {
      success: false;
      error: string;
    };

const BLOCKING_POLICY_STATUSES: InsurancePolicyStatus[] = [
  "PENDING_PAYMENT",
  "PAYMENT_PROCESSING",
  "PENDING_ISSUANCE",
  "ACTIVE",
];

function toStringArray(value: Prisma.JsonValue | null): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is string => typeof item === "string");
}

export async function purchaseInsurancePolicyAction(
  input: PurchaseInsurancePolicyInput,
): Promise<PurchaseInsurancePolicyResult> {
  try {
    const userId = await getCurrentUserId();

    if (!userId) {
      return {
        success: false,
        error: "Your session has expired. Please sign in again.",
      };
    }

    if (
      !input.productId ||
      !input.planId ||
      !input.termsAccepted ||
      !(
        input.productType === "INVESTMENT_ORDER" ||
        input.productType === "SAVINGS_ACCOUNT"
      )
    ) {
      return {
        success: false,
        error: "Please complete the insurance purchase requirements.",
      };
    }

    const profile = await prisma.investorProfile.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!profile) {
      return {
        success: false,
        error: "Your investor profile could not be found.",
      };
    }

    const result = await prisma.$transaction(
      async (tx) => {
        let eligibleAmount = new Prisma.Decimal(0);
        let currency = "";
        let investmentDurationDays: number | null = null;
        let investmentOrderId: string | null = null;
        let savingsAccountId: string | null = null;

        if (input.productType === "INVESTMENT_ORDER") {
          const order = await tx.investmentOrder.findFirst({
            where: {
              id: input.productId,
              investorProfileId: profile.id,
              status: "CONFIRMED",
              paidAt: { not: null },
            },
            select: {
              id: true,
              amount: true,
              amountPaid: true,
              currency: true,
              investmentPlan: {
                select: {
                  durationDays: true,
                },
              },
            },
          });

          if (!order || order.amountPaid.lt(order.amount)) {
            throw new Error(
              "This investment order is no longer eligible for insurance.",
            );
          }

          eligibleAmount = order.amount;
          currency = order.currency;
          investmentDurationDays = order.investmentPlan.durationDays;
          investmentOrderId = order.id;
        } else {
          const account = await tx.savingsAccount.findFirst({
            where: {
              id: input.productId,
              investorProfileId: profile.id,
              status: "ACTIVE",
              OR: [
                {
                  savingsFundingIntents: {
                    some: {
                      status: {
                        in: ["PAID", "CREDITED"],
                      },
                    },
                  },
                },
                {
                  transactions: {
                    some: {
                      type: "DEPOSIT",
                    },
                  },
                },
              ],
            },
            select: {
              id: true,
              balance: true,
              currency: true,
            },
          });

          if (!account) {
            throw new Error(
              "This savings account is no longer eligible for insurance.",
            );
          }

          eligibleAmount = account.balance;
          currency = account.currency;
          savingsAccountId = account.id;
        }

        const existingPolicy = await tx.insurancePolicy.findFirst({
          where: {
            investorProfileId: profile.id,
            ...(investmentOrderId
              ? { investmentOrderId }
              : { savingsAccountId }),
            status: {
              in: BLOCKING_POLICY_STATUSES,
            },
          },
          select: {
            id: true,
          },
        });

        if (existingPolicy) {
          throw new Error(
            "An active or pending insurance policy already exists for this product.",
          );
        }

        const plan = await tx.insurancePlan.findFirst({
          where: {
            id: input.planId,
            status: "ACTIVE",
            productTypes: {
              has: input.productType,
            },
            currency,
            OR: [
              { providerId: null },
              {
                provider: {
                  isActive: true,
                },
              },
            ],
          },
          include: {
            provider: {
              select: {
                name: true,
              },
            },
          },
        });

        if (!plan) {
          throw new Error(
            "This insurance plan is no longer available for the selected product.",
          );
        }

        if (input.acceptedTermsVersion !== plan.termsVersion) {
          throw new Error(
            "The insurance terms have changed. Please review and accept the latest terms.",
          );
        }

        const pricing = calculateInsurancePricing({
          plan,
          eligibleAmount,
          productType: input.productType,
          investmentDurationDays,
        });

        const {
          eligibleAmount: validatedCapital,
          coverageDays,
          premiumAmount,
        } = pricing;

        const termsAcceptedAt = new Date();
        const policyId = randomUUID();

        const referenceDate = termsAcceptedAt
          .toISOString()
          .slice(0, 10)
          .replaceAll("-", "");

        const policyNumber = `POL-${referenceDate}-${randomBytes(4).toString("hex").toUpperCase()}`;

        const paymentReference = `INSP-${referenceDate}-${randomBytes(4).toString("hex").toUpperCase()}`;

        const benefits = toStringArray(plan.benefits);
        const exclusions = toStringArray(plan.exclusions);
        const terms = toStringArray(plan.terms);

        const planSnapshot: Prisma.InputJsonValue = {
          planId: plan.id,
          name: plan.name,
          slug: plan.slug,
          description: plan.description ?? "",
          providerName: plan.provider?.name ?? "",
          currency: plan.currency,
          premiumCalculation: plan.premiumCalculation,
          fixedPremium: plan.fixedPremium?.toString() ?? "",
          premiumRate: plan.premiumRate?.toString() ?? "",
          minimumPremium: plan.minimumPremium?.toString() ?? "",
          maximumPremium: plan.maximumPremium?.toString() ?? "",
          minimumEligibleAmount: plan.minimumEligibleAmount?.toString() ?? "",
          maximumEligibleAmount: plan.maximumEligibleAmount?.toString() ?? "",
          coverageDuration: plan.coverageDuration,
          coverageDurationDays: plan.coverageDurationDays ?? 0,
          resolvedCoverageDays: coverageDays,
          eligibleAmount: validatedCapital.toFixed(2),
          premiumAmount: premiumAmount.toFixed(2),
          coverageAmount: validatedCapital.toFixed(2),
        };

        const termsSnapshot: Prisma.InputJsonValue = {
          version: plan.termsVersion ?? "",
          acceptedAt: termsAcceptedAt.toISOString(),
          benefits,
          exclusions,
          terms,
        };

        const policy = await tx.insurancePolicy.create({
          data: {
            id: policyId,
            policyNumber,
            investorProfileId: profile.id,
            insurancePlanId: plan.id,
            investmentOrderId,
            savingsAccountId,
            status: "PENDING_PAYMENT",
            premiumAmount,
            coverageAmount: validatedCapital,
            currency,
            acceptedTermsVersion: plan.termsVersion,
            termsAcceptedAt,
            planSnapshot,
            termsSnapshot,
            purchasedAt: termsAcceptedAt,
          },
          select: {
            id: true,
          },
        });

        await tx.insurancePayment.create({
          data: {
            insurancePolicyId: policy.id,
            reference: paymentReference,
            idempotencyKey: `insurance-policy:${policy.id}:premium:v1`,
            amount: premiumAmount,
            currency,
            status: "INITIATED",
            metadata: {
              productType: input.productType,
              productId: input.productId,
              insurancePlanId: plan.id,
              coverageDays,
            },
          },
        });

        return policy;
      },
      {
        isolationLevel: "Serializable",
      },
    );

    revalidatePath("/account/dashboard/user/insurance");

    return {
      success: true,
      policyId: result.id,
      checkoutUrl: `/account/dashboard/checkout?targetType=INSURANCE_POLICY&targetId=${encodeURIComponent(result.id)}`,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Unable to create your insurance policy. Please try again.",
    };
  }
}
