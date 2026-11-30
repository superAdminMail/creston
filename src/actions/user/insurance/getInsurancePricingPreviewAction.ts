"use server";

import { InsuranceProductType, Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/getCurrentUser";
import { calculateInsurancePricing } from "@/lib/services/insurance/insurancePricingEngine";

type GetInsurancePricingPreviewInput = {
  productType: InsuranceProductType;
  productId: string;
  planId: string;
};

type InsurancePricingPreviewResult =
  | {
      success: true;
      preview: {
        eligibleAmount: string;
        coverageAmount: string;
        premiumAmount: string;
        coverageDays: number;
        currency: string;
        planId: string;
        planName: string;
        providerName: string | null;
        termsVersion: string | null;
      };
    }
  | {
      success: false;
      error: string;
    };

export async function getInsurancePricingPreviewAction(
  input: GetInsurancePricingPreviewInput,
): Promise<InsurancePricingPreviewResult> {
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
      !(
        input.productType === "INVESTMENT_ORDER" ||
        input.productType === "SAVINGS_ACCOUNT"
      )
    ) {
      return {
        success: false,
        error: "Unable to generate the insurance pricing preview.",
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

    let eligibleAmount = new Prisma.Decimal(0);
    let currency = "";
    let investmentDurationDays: number | null = null;

    if (input.productType === "INVESTMENT_ORDER") {
      const order = await prisma.investmentOrder.findFirst({
        where: {
          id: input.productId,
          investorProfileId: profile.id,
          status: "CONFIRMED",
          paidAt: { not: null },
        },
        select: {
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
        return {
          success: false,
          error: "This investment order is no longer eligible for insurance.",
        };
      }

      eligibleAmount = order.amount;
      currency = order.currency;
      investmentDurationDays = order.investmentPlan.durationDays;
    } else {
      const account = await prisma.savingsAccount.findFirst({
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
          balance: true,
          currency: true,
        },
      });

      if (!account) {
        return {
          success: false,
          error: "This savings account is no longer eligible for insurance.",
        };
      }

      eligibleAmount = account.balance;
      currency = account.currency;
    }

    const plan = await prisma.insurancePlan.findFirst({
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
      return {
        success: false,
        error: "This insurance plan is no longer available.",
      };
    }

    const pricing = calculateInsurancePricing({
      plan,
      eligibleAmount,
      productType: input.productType,
      investmentDurationDays,
    });

    return {
      success: true,
      preview: {
        eligibleAmount: pricing.eligibleAmount.toFixed(2),
        coverageAmount: pricing.eligibleAmount.toFixed(2),
        premiumAmount: pricing.premiumAmount.toFixed(2),
        coverageDays: pricing.coverageDays,
        currency,
        planId: plan.id,
        planName: plan.name,
        providerName: plan.provider?.name ?? plan.providerName ?? null,
        termsVersion: plan.termsVersion,
      },
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Unable to generate the insurance pricing preview.",
    };
  }
}
