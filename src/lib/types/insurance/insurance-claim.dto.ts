export type InsuranceClaimStatusDTO =
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "ADDITIONAL_INFORMATION_REQUIRED"
  | "APPROVED"
  | "REJECTED"
  | "SETTLED"
  | "WITHDRAWN";

export type InsuranceClaimDirectoryItemDTO = {
  id: string;
  claimReference: string;
  status: InsuranceClaimStatusDTO;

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

  policy: {
    id: string;
    policyNumber: string;
    status: string;
    coverageAmount: number;
    premiumAmount: number;
    customer: {
      name: string;
      email: string;
    };
    plan: {
      id: string;
      name: string;
    };
  };
};

export type InsuranceClaimDirectoryStatsDTO = {
  total: number;
  submitted: number;
  underReview: number;
  additionalInformationRequired: number;
  approved: number;
  rejected: number;
  settled: number;
  withdrawn: number;
};

export type InsuranceClaimsPageDTO = {
  claims: InsuranceClaimDirectoryItemDTO[];
  stats: InsuranceClaimDirectoryStatsDTO;
};
