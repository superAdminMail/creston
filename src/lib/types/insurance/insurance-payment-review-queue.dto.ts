export type InsurancePaymentReviewQueueStatus =
  | "INITIATED"
  | "PENDING_REVIEW"
  | "PROCESSING"
  | "SUCCEEDED"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED";

export type InsurancePaymentReviewQueueItem = {
  id: string;
  reference: string;
  amount: number;
  currency: string;
  status: InsurancePaymentReviewQueueStatus;
  paymentProvider: string | null;
  providerReference: string | null;
  submittedAt: string;
  depositorName: string | null;
  depositorAccountName: string | null;
  transferReference: string | null;
  receiptFileName: string | null;
  customer: {
    name: string;
    email: string;
  };
  policy: {
    id: string;
    policyNumber: string;
    planName: string;
  };
};
