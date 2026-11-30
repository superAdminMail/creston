export type InsuranceProductTypeDTO = "INVESTMENT_ORDER" | "SAVINGS_ACCOUNT";

export type InsurancePlanStatusDTO =
  | "DRAFT"
  | "ACTIVE"
  | "INACTIVE"
  | "ARCHIVED";

export type InsurancePremiumCalculationDTO =
  | "FIXED"
  | "PERCENTAGE"
  | "PROVIDER_QUOTE";

export type InsuranceCoverageDurationDTO =
  | "MATCH_PRODUCT_DURATION"
  | "FIXED_DAYS";

export type InsurancePolicyStatusDTO =
  | "PENDING_PAYMENT"
  | "PAYMENT_PROCESSING"
  | "PENDING_ISSUANCE"
  | "ACTIVE"
  | "DECLINED"
  | "EXPIRED"
  | "CANCELLED"
  | "PAYMENT_FAILED";

export type InsuranceProviderDTO = {
  id: string;
  name: string;
  legalName: string | null;
  country: string | null;
  website: string | null;
  supportEmail: string | null;
  claimsEmail: string | null;
  isActive: boolean;
};

export type InsurancePlanContentDTO = {
  title: string;
  description: string;
};

export type InsurancePlanTermDTO = InsurancePlanContentDTO;

export type InsurancePolicySummaryDTO = {
  id: string;
  policyNumber: string;
  status: InsurancePolicyStatusDTO;
  premiumAmount: number;
  coverageAmount: number;
  currency: string;
  coverageStartDate: string | null;
  coverageEndDate: string | null;
  createdAt: string;
  customer: {
    name: string | null;
    email: string;
  };
};

export type InsurancePlanDTO = {
  id: string;
  name: string;
  slug: string;
  description: string | null;

  providerName: string | null;

  productTypes: InsuranceProductTypeDTO[];

  premium: {
    calculation: InsurancePremiumCalculationDTO;
    fixedAmount: number | null;
    rate: number | null;
    minimum: number | null;
    maximum: number | null;
    currency: string;
  };

  eligibility: {
    minimumAmount: number | null;
    maximumAmount: number | null;
  };

  coverage: {
    duration: InsuranceCoverageDurationDTO;
    durationDays: number | null;
  };

  benefits: InsurancePlanContentDTO[];
  exclusions: InsurancePlanContentDTO[];

  terms: {
    version: string | null;
    items: InsurancePlanTermDTO[];
    fileAttached: boolean;
  };

  status: InsurancePlanStatusDTO;
  sortOrder: number;

  provider: InsuranceProviderDTO | null;

  statistics: {
    totalPolicies: number;
    activePolicies: number;
  };

  policies: InsurancePolicySummaryDTO[];

  createdAt: string;
  updatedAt: string;
};

export type InsurancePlanDirectoryItemDTO = Pick<
  InsurancePlanDTO,
  | "id"
  | "name"
  | "slug"
  | "description"
  | "productTypes"
  | "premium"
  | "eligibility"
  | "coverage"
  | "status"
  | "sortOrder"
  | "createdAt"
> & {
  provider: Pick<InsuranceProviderDTO, "id" | "name"> | null;
  policyCount: number;
};

export type InsurancePlanDirectoryStatsDTO = {
  total: number;
  active: number;
  draft: number;
  inactive: number;
  archived: number;
};
