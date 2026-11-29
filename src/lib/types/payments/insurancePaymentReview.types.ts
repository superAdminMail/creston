import type {
  InsurancePaymentStatus,
  InsurancePolicyStatus,
} from "@/generated/prisma";

export type InsurancePaymentReviewListItem = {
  id: string;
  reference: string;
  policyId: string;
  policyNumber: string;
  paymentStatus: InsurancePaymentStatus;
  policyStatus: InsurancePolicyStatus;
  amount: number;
  currency: string;
  submittedAt: string;
  depositorName: string | null;
  transferReference: string | null;
  proofMode: string | null;
  receiptFileId: string | null;
  investor: {
    id: string;
    name: string | null;
    email: string;
  };
  planName: string;
  insuredProduct: string;
};
