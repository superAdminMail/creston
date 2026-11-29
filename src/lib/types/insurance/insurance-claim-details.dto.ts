import type { InsuranceClaimStatusDTO } from "@/lib/types/insurance/insurance-claim.dto";

export type InsuranceClaimDetailsDTO = {
  id: string;
  claimReference: string;
  status: InsuranceClaimStatusDTO;

  description: string;

  requestedAmount: number | null;
  approvedAmount: number | null;
  settledAmount: number | null;
  settlementReference: string | null;
  currency: string;

  submittedAt: string;
  reviewedAt: string | null;
  resolvedAt: string | null;
  settledAt: string | null;

  decisionReason: string | null;

  customer: {
    investorProfileId: string;
    name: string;
    email: string;
  };

  policy: {
    id: string;
    policyNumber: string;
    status: string;
    premiumAmount: number;
    coverageAmount: number;
    currency: string;
  };

  plan: {
    id: string;
    name: string;
    description: string | null;
    provider: string | null;
  };

  createdAt: string;
  updatedAt: string;
};
