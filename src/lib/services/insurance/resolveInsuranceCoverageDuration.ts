import {
  InsuranceCoverageDuration,
  InsuranceProductType,
} from "@/generated/prisma";

type ResolveInsuranceCoverageDurationInput = {
  coverageDuration: InsuranceCoverageDuration;
  coverageDurationDays: number | null;
  productType: InsuranceProductType;
  investmentDurationDays: number | null;
};

export function resolveInsuranceCoverageDuration(
  input: ResolveInsuranceCoverageDurationInput,
): number {
  if (input.coverageDuration === "FIXED_DAYS") {
    const days = input.coverageDurationDays;

    if (days === null || !Number.isInteger(days) || days <= 0) {
      throw new Error(
        "This insurance plan has an invalid coverage duration configuration.",
      );
    }

    return days;
  }

  if (input.coverageDuration === "MATCH_PRODUCT_DURATION") {
    if (input.productType === "SAVINGS_ACCOUNT") {
      return 30;
    }

    if (input.productType === "INVESTMENT_ORDER") {
      const days = input.investmentDurationDays;

      if (days === null || !Number.isInteger(days) || days <= 0) {
        throw new Error(
          "The selected investment has no valid duration for insurance coverage.",
        );
      }

      return days;
    }
  }

  throw new Error("Unable to resolve the insurance coverage duration.");
}
