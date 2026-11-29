export type Policy = {
  id: string;
  policyNumber: string;
  status: string;
  premiumAmount: number;
  coverageAmount: number;
  currency: string;
  coverageStartsAt: string | null;
  coverageEndsAt: string | null;
  purchasedAt: string;
  issuedAt: string | null;
  planName: string;
  latestPaymentStatus: string | null;
  latestPaymentPaidAt: string | null;
};

export type InvestmentOrder = {
  id: string;
  planName: string;
  amount: number;
  amountPaid: number;
  currency: string;
  status: string;
  paidAt: string | null;
  confirmedAt: string | null;
  createdAt: string;
  isEligible: boolean;
  eligibilityMessage: string | null;
  policy: Policy | null;
};

export type SavingsAccount = {
  id: string;
  name: string;
  productName: string;
  balance: number;
  currency: string;
  status: string;
  createdAt: string;
  hasPaidFunding: boolean;
  lastPaidAt: string | null;
  isEligible: boolean;
  eligibilityMessage: string | null;
  policy: Policy | null;
};

export type InsuranceOverviewClientProps = {
  investmentOrders: InvestmentOrder[];
  savingsAccounts: SavingsAccount[];
};

export type FilterType =
  | "ALL"
  | "INVESTMENTS"
  | "SAVINGS"
  | "INSURED"
  | "UNINSURED"
  | "PENDING";

export type InsuranceItem = {
  id: string;
  type: "INVESTMENT" | "SAVINGS";
  name: string;
  subtitle: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
  isEligible: boolean;
  eligibilityMessage: string | null;
  policy: Policy | null;
};
