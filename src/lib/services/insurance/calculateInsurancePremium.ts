import { InsurancePremiumCalculation, Prisma } from "@/generated/prisma";

type InsurancePremiumPlanConfig = {
  premiumCalculation: InsurancePremiumCalculation;
  fixedPremium: Prisma.Decimal | null;
  premiumRate: Prisma.Decimal | null;
  minimumPremium: Prisma.Decimal | null;
  maximumPremium: Prisma.Decimal | null;
};

type CalculateInsurancePremiumInput = {
  plan: InsurancePremiumPlanConfig;
  eligibleAmount: Prisma.Decimal | number | string;
  coverageDays: number;
};

type CalculateInsurancePremiumResult = {
  premiumAmount: Prisma.Decimal;
};

function toDecimal(value: Prisma.Decimal | number | string): Prisma.Decimal {
  return new Prisma.Decimal(value);
}

export function calculateInsurancePremium(
  input: CalculateInsurancePremiumInput,
): CalculateInsurancePremiumResult {
  const capital = toDecimal(input.eligibleAmount);
  const { plan, coverageDays } = input;

  if (!capital.isFinite() || capital.lte(0)) {
    throw new Error("The eligible capital amount is invalid.");
  }

  if (!Number.isInteger(coverageDays) || coverageDays <= 0) {
    throw new Error("The insurance coverage duration is invalid.");
  }

  let premium: Prisma.Decimal;

  if (plan.premiumCalculation === "FIXED") {
    if (plan.fixedPremium === null) {
      throw new Error("This insurance plan has no configured fixed premium.");
    }

    premium = toDecimal(plan.fixedPremium);
  } else if (plan.premiumCalculation === "PERCENTAGE") {
    if (plan.premiumRate === null) {
      throw new Error("This insurance plan has no configured premium rate.");
    }

    const rate = toDecimal(plan.premiumRate);

    if (!rate.isFinite() || rate.lte(0)) {
      throw new Error("This insurance plan has an invalid premium rate.");
    }

    premium = capital.mul(rate).div(100).mul(coverageDays).div(30);
  } else {
    throw new Error("This insurance plan requires a provider quote.");
  }

  if (!premium.isFinite() || premium.lte(0)) {
    throw new Error("The calculated insurance premium is invalid.");
  }

  if (plan.minimumPremium !== null) {
    const minimumPremium = toDecimal(plan.minimumPremium);

    if (!minimumPremium.isFinite() || minimumPremium.lt(0)) {
      throw new Error("The insurance plan has an invalid minimum premium.");
    }

    premium = Prisma.Decimal.max(premium, minimumPremium);
  }

  if (plan.maximumPremium !== null) {
    const maximumPremium = toDecimal(plan.maximumPremium);

    if (!maximumPremium.isFinite() || maximumPremium.lt(0)) {
      throw new Error("The insurance plan has an invalid maximum premium.");
    }

    premium = Prisma.Decimal.min(premium, maximumPremium);
  }

  if (
    plan.minimumPremium !== null &&
    plan.maximumPremium !== null &&
    toDecimal(plan.minimumPremium).gt(toDecimal(plan.maximumPremium))
  ) {
    throw new Error(
      "The insurance plan's minimum premium exceeds its maximum premium.",
    );
  }

  premium = premium.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

  if (!premium.isFinite() || premium.lte(0)) {
    throw new Error("The calculated insurance premium is invalid.");
  }

  return {
    premiumAmount: premium,
  };
}
