import type {
  InsuranceCoverageDuration,
  InsurancePremiumCalculation,
  InsuranceProductType,
} from "@/generated/prisma";

export type InsurancePurchaseProductDTO = {
  id: string;
  name: string;
  amount: number;
  currency: string;
  durationDays: number | null;
};

export type InsurancePurchasePlanDTO = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  currency: string;
  premiumCalculation: InsurancePremiumCalculation;
  premiumAmount: number;
  coverageDuration: InsuranceCoverageDuration;
  coverageDurationDays: number | null;
  benefits: string[];
  exclusions: string[];
  terms: string[];
  termsVersion: string | null;
  providerName: string | null;
  minimumPremium: number | null;
  maximumPremium: number | null;
};

export type InsurancePurchaseDTO = {
  productType: InsuranceProductType;
  product: InsurancePurchaseProductDTO;
  plans: InsurancePurchasePlanDTO[];
};
