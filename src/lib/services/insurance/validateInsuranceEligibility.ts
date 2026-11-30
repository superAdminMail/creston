import { Prisma } from "@/generated/prisma";

type ValidateInsuranceEligibilityInput = {
  eligibleAmount: Prisma.Decimal | number | string;
  minimumEligibleAmount: Prisma.Decimal | null;
  maximumEligibleAmount: Prisma.Decimal | null;
};

function toDecimal(value: Prisma.Decimal | number | string): Prisma.Decimal {
  return new Prisma.Decimal(value);
}

export function validateInsuranceEligibility(
  input: ValidateInsuranceEligibilityInput,
): void {
  const eligibleAmount = toDecimal(input.eligibleAmount);

  if (!eligibleAmount.isFinite() || eligibleAmount.lte(0)) {
    throw new Error("The eligible capital amount is invalid.");
  }

  const minimum =
    input.minimumEligibleAmount === null
      ? null
      : toDecimal(input.minimumEligibleAmount);

  const maximum =
    input.maximumEligibleAmount === null
      ? null
      : toDecimal(input.maximumEligibleAmount);

  if (minimum !== null && (!minimum.isFinite() || minimum.lt(0))) {
    throw new Error(
      "This insurance plan has an invalid minimum eligibility amount.",
    );
  }

  if (maximum !== null && (!maximum.isFinite() || maximum.lt(0))) {
    throw new Error(
      "This insurance plan has an invalid maximum eligibility amount.",
    );
  }

  if (minimum !== null && maximum !== null && minimum.gt(maximum)) {
    throw new Error(
      "This insurance plan's minimum eligibility amount exceeds its maximum.",
    );
  }

  if (minimum !== null && eligibleAmount.lt(minimum)) {
    throw new Error(
      "The capital amount is below the minimum eligible amount for this insurance plan.",
    );
  }

  if (maximum !== null && eligibleAmount.gt(maximum)) {
    throw new Error(
      "The capital amount exceeds the maximum eligible amount for this insurance plan.",
    );
  }
}
