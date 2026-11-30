import {
  InsuranceCoverageDuration,
  InsurancePremiumCalculation,
  InsuranceProductType,
  Prisma,
} from "@/generated/prisma";

import { calculateInsurancePremium } from "./calculateInsurancePremium";
import { resolveInsuranceCoverageDuration } from "./resolveInsuranceCoverageDuration";
import { validateInsuranceEligibility } from "./validateInsuranceEligibility";

type InsurancePricingPlanConfig = {
  premiumCalculation: InsurancePremiumCalculation;
  fixedPremium: Prisma.Decimal | null;
  premiumRate: Prisma.Decimal | null;
  minimumPremium: Prisma.Decimal | null;
  maximumPremium: Prisma.Decimal | null;
  minimumEligibleAmount: Prisma.Decimal | null;
  maximumEligibleAmount: Prisma.Decimal | null;
  coverageDuration: InsuranceCoverageDuration;
  coverageDurationDays: number | null;
};

type InsurancePricingEngineInput = {
  plan: InsurancePricingPlanConfig;
  eligibleAmount: Prisma.Decimal | number | string;
  productType: InsuranceProductType;
  investmentDurationDays: number | null;
};

type InsurancePricingEngineResult = {
  eligibleAmount: Prisma.Decimal;
  coverageDays: number;
  premiumAmount: Prisma.Decimal;
};

export function calculateInsurancePricing(
  input: InsurancePricingEngineInput,
): InsurancePricingEngineResult {
  const eligibleAmount = new Prisma.Decimal(input.eligibleAmount);

  validateInsuranceEligibility({
    eligibleAmount,
    minimumEligibleAmount: input.plan.minimumEligibleAmount,
    maximumEligibleAmount: input.plan.maximumEligibleAmount,
  });

  const coverageDays = resolveInsuranceCoverageDuration({
    coverageDuration: input.plan.coverageDuration,
    coverageDurationDays: input.plan.coverageDurationDays,
    productType: input.productType,
    investmentDurationDays: input.investmentDurationDays,
  });

  const { premiumAmount } = calculateInsurancePremium({
    plan: input.plan,
    eligibleAmount,
    coverageDays,
  });

  return {
    eligibleAmount,
    coverageDays,
    premiumAmount,
  };
}
