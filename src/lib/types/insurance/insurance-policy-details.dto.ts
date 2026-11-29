import type {
  InsurancePolicyStatusDTO,
  InsurancePolicyProductTypeDTO,
} from "@/lib/types/insurance/insurance-policy.dto";

export type InsurancePolicyDetailsDTO = {
  id: string;
  policyNumber: string;
  status: InsurancePolicyStatusDTO;

  product: {
    type: InsurancePolicyProductTypeDTO;
    id: string;
    name: string;
    status: string;
  };

  customer: {
    investorProfileId: string;
    name: string;
    email: string;
  };

  plan: {
    id: string;
    name: string;
    description: string | null;
    provider: string | null;
  };

  financials: {
    premiumAmount: number;
    coverageAmount: number;
    currency: string;
  };

  coverage: {
    startsAt: string | null;
    endsAt: string | null;
    purchasedAt: string;
    issuedAt: string | null;
    cancelledAt: string | null;
    expiredAt: string | null;
  };

  terms: {
    acceptedVersion: string | null;
    acceptedAt: string | null;
    snapshot: unknown;
  };

  planSnapshot: unknown;

  providerPolicyReference: string | null;

  payments: {
    id: string;
    reference: string;
    amount: number;
    currency: string;
    status: string;
    paymentProvider: string | null;
    providerReference: string | null;
    paidAt: string | null;
    createdAt: string;
  }[];

  claims: {
    id: string;
    claimReference: string;
    status: string;
    description: string;
    requestedAmount: number | null;
    approvedAmount: number | null;
    settledAmount: number | null;
    currency: string;
    submittedAt: string;
    reviewedAt: string | null;
    resolvedAt: string | null;
    settledAt: string | null;
    decisionReason: string | null;
  }[];

  createdAt: string;
  updatedAt: string;
};
