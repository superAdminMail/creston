export type InsurancePaymentDetailDTO = {
  id: string;
  reference: string;
  amount: number;
  currency: string;
  status:
    | "INITIATED"
    | "PENDING_REVIEW"
    | "PROCESSING"
    | "SUCCEEDED"
    | "FAILED"
    | "CANCELLED"
    | "REFUNDED"
    | "PARTIALLY_REFUNDED";

  paymentProvider: string | null;
  providerReference: string | null;

  paidAt: string | null;
  failedAt: string | null;
  refundedAt: string | null;
  failureReason: string | null;

  createdAt: string;
  updatedAt: string;

  policy: {
    id: string;
    policyNumber: string;
    status: string;

    premiumAmount: number;
    coverageAmount: number;
    currency: string;

    purchasedAt: string;
    issuedAt: string | null;
    coverageStartsAt: string | null;
    coverageEndsAt: string | null;

    customer: {
      name: string;
      email: string;
    };

    plan: {
      name: string;
    };

    investmentOrderId: string | null;
    savingsAccountId: string | null;
  };
};
