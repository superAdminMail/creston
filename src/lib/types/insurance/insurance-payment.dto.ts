export type InsurancePaymentStatusDTO =
  | "INITIATED"
  | "PENDING_REVIEW"
  | "PROCESSING"
  | "SUCCEEDED"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED";

export type InsurancePaymentDirectoryItemDTO = {
  id: string;
  reference: string;
  amount: number;
  currency: string;
  status: InsurancePaymentStatusDTO;

  paymentProvider: string | null;
  providerReference: string | null;

  paidAt: string | null;
  failedAt: string | null;
  refundedAt: string | null;
  failureReason: string | null;

  createdAt: string;

  policy: {
    id: string;
    policyNumber: string;
    status: string;
    customer: {
      name: string;
      email: string;
    };
    plan: {
      name: string;
    };
  };
};

export type InsurancePaymentDirectoryStatsDTO = {
  total: number;
  initiated: number;
  pendingReview: number;
  processing: number;
  succeeded: number;
  failed: number;
  cancelled: number;
  refunded: number;
  partiallyRefunded: number;
};

export type InsurancePaymentsPageDTO = {
  payments: InsurancePaymentDirectoryItemDTO[];
  stats: InsurancePaymentDirectoryStatsDTO;
};
