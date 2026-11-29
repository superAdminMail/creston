export type InsurancePolicyStatusDTO =
  | "PENDING_PAYMENT"
  | "PAYMENT_PROCESSING"
  | "PENDING_ISSUANCE"
  | "ACTIVE"
  | "DECLINED"
  | "EXPIRED"
  | "CANCELLED"
  | "PAYMENT_FAILED";

export type InsurancePolicyProductTypeDTO =
  | "INVESTMENT_ORDER"
  | "SAVINGS_ACCOUNT";

export type InsurancePolicyDirectoryItemDTO = {
  id: string;
  policyNumber: string;
  status: InsurancePolicyStatusDTO;

  productType: InsurancePolicyProductTypeDTO;
  productName: string;

  premiumAmount: number;
  coverageAmount: number;
  currency: string;

  coverageStartsAt: string | null;
  coverageEndsAt: string | null;

  purchasedAt: string;
  issuedAt: string | null;
  createdAt: string;

  providerPolicyReference: string | null;

  customer: {
    name: string;
    email: string;
  };

  plan: {
    id: string;
    name: string;
  };

  paymentSummary: {
    totalPayments: number;
    successfulPayments: number;
  };

  claimSummary: {
    totalClaims: number;
  };
};

export type InsurancePolicyDirectoryStatsDTO = {
  total: number;
  pendingPayment: number;
  paymentProcessing: number;
  pendingIssuance: number;
  active: number;
  declined: number;
  expired: number;
  cancelled: number;
  paymentFailed: number;
};

export type InsurancePoliciesPageDTO = {
  policies: InsurancePolicyDirectoryItemDTO[];
  stats: InsurancePolicyDirectoryStatsDTO;
};
