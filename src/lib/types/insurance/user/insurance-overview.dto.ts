import type {
  InsurancePolicyStatus,
  InsurancePaymentStatus,
  InvestmentOrderStatus,
  SavingsStatus,
} from "@/generated/prisma";

export type InsuranceUserPolicySummaryDTO = {
  id: string;
  policyNumber: string;
  status: InsurancePolicyStatus;
  premiumAmount: number;
  coverageAmount: number;
  currency: string;
  coverageStartsAt: string | null;
  coverageEndsAt: string | null;
  purchasedAt: string;
  issuedAt: string | null;
  planName: string;
  latestPaymentStatus: InsurancePaymentStatus | null;
  latestPaymentPaidAt: string | null;
};

export type InsuranceUserInvestmentDTO = {
  id: string;
  planName: string;
  amount: number;
  amountPaid: number;
  currency: string;
  status: InvestmentOrderStatus;
  paidAt: string | null;
  confirmedAt: string | null;
  createdAt: string;
  isEligible: boolean;
  policy: InsuranceUserPolicySummaryDTO | null;
};

export type InsuranceUserSavingsDTO = {
  id: string;
  name: string;
  productName: string;
  balance: number;
  currency: string;
  status: SavingsStatus;
  createdAt: string;
  hasPaidFunding: boolean;
  lastPaidAt: string | null;
  isEligible: boolean;
  policy: InsuranceUserPolicySummaryDTO | null;
};

export type InsuranceUserOverviewDTO = {
  investmentOrders: InsuranceUserInvestmentDTO[];
  savingsAccounts: InsuranceUserSavingsDTO[];
};
