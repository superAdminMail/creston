"use server";

import { revalidatePath } from "next/cache";

import {
  InsurancePolicyStatus,
  InsuranceProductType,
  InsurancePremiumCalculation,
} from "@/generated/prisma";
import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/getCurrentUser";

import { randomBytes, randomUUID } from "node:crypto";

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

function toNumber(value: Prisma.Decimal | number | string | null): number {
  return Number(value ?? 0);
}

function toStringArray(value: Prisma.JsonValue | null): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is string => typeof item === "string");
}

function calculatePremium(
  plan: {
    premiumCalculation: InsurancePremiumCalculation;
    fixedPremium: Prisma.Decimal | null;
    premiumRate: Prisma.Decimal | null;
    minimumPremium: Prisma.Decimal | null;
    maximumPremium: Prisma.Decimal | null;
  },
  eligibleAmount: number,
): number {
  let premium = 0;

  if (plan.premiumCalculation === "FIXED") {
    if (plan.fixedPremium === null) {
      throw new Error("This insurance plan has no configured premium.");
    }

    premium = toNumber(plan.fixedPremium);
  } else if (plan.premiumCalculation === "PERCENTAGE") {
    if (plan.premiumRate === null) {
      throw new Error("This insurance plan has no configured premium rate.");
    }

    premium = (eligibleAmount * toNumber(plan.premiumRate)) / 100;
  } else {
    throw new Error("This insurance plan requires a provider quote.");
  }

  if (plan.minimumPremium !== null) {
    premium = Math.max(premium, toNumber(plan.minimumPremium));
  }

  if (plan.maximumPremium !== null) {
    premium = Math.min(premium, toNumber(plan.maximumPremium));
  }

  const roundedPremium = Number(premium.toFixed(2));

  if (!Number.isFinite(roundedPremium) || roundedPremium <= 0) {
    throw new Error("The calculated insurance premium is invalid.");
  }

  return roundedPremium;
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
        let eligibleAmount = 0;
        let currency = "";
        let durationDays: number | null = null;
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

          if (!order || toNumber(order.amountPaid) < toNumber(order.amount)) {
            throw new Error(
              "This investment order is no longer eligible for insurance.",
            );
          }

          eligibleAmount = toNumber(order.amount);
          currency = order.currency;
          durationDays = order.investmentPlan.durationDays;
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

          eligibleAmount = toNumber(account.balance);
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

        if (
          plan.minimumEligibleAmount !== null &&
          eligibleAmount < toNumber(plan.minimumEligibleAmount)
        ) {
          throw new Error(
            "The selected product does not meet this plan's minimum eligibility amount.",
          );
        }

        if (
          plan.maximumEligibleAmount !== null &&
          eligibleAmount > toNumber(plan.maximumEligibleAmount)
        ) {
          throw new Error(
            "The selected product exceeds this plan's maximum eligibility amount.",
          );
        }

        if (
          plan.coverageDuration === "FIXED_DAYS" &&
          (!plan.coverageDurationDays || plan.coverageDurationDays <= 0)
        ) {
          throw new Error(
            "This insurance plan has an invalid coverage duration.",
          );
        }

        if (
          plan.coverageDuration === "MATCH_PRODUCT_DURATION" &&
          input.productType === "INVESTMENT_ORDER" &&
          (!durationDays || durationDays <= 0)
        ) {
          throw new Error(
            "The selected investment has no valid duration for this insurance plan.",
          );
        }

        if (input.acceptedTermsVersion !== plan.termsVersion) {
          throw new Error(
            "The insurance terms have changed. Please review and accept the latest terms.",
          );
        }

        const premiumAmount = calculatePremium(plan, eligibleAmount);
        const termsAcceptedAt = new Date();
        const policyId = randomUUID();

        const referenceDate = new Date()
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
          coverageDuration: plan.coverageDuration,
          coverageDurationDays: plan.coverageDurationDays ?? 0,
          eligibleAmount: eligibleAmount.toFixed(2),
          premiumAmount: premiumAmount.toFixed(2),
          coverageAmount: eligibleAmount.toFixed(2),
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
            coverageAmount: eligibleAmount,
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
