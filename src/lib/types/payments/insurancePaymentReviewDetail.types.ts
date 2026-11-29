import type {
  InsurancePaymentStatus,
  InsurancePolicyStatus,
} from "@/generated/prisma";

export type InsurancePaymentReviewDetail = {
  id: string;
  reference: string;
  paymentStatus: InsurancePaymentStatus;
  policyStatus: InsurancePolicyStatus;
  amount: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
  paidAt: string | null;
  failureReason: string | null;
  proof: {
    proofMode: string | null;
    claimedAmount: number | null;
    depositorName: string | null;
    depositorAccountName: string | null;
    depositorAccountNo: string | null;
    transferReference: string | null;
    note: string | null;
    submittedAt: string | null;
    submittedByUserId: string | null;
  };
  receipt: {
    id: string;
    fileName: string;
    originalName: string | null;
    mimeType: string | null;
    url: string | null;
    sizeBytes: number | null;
  } | null;
  policy: {
    id: string;
    policyNumber: string;
    status: InsurancePolicyStatus;
    premiumAmount: number;
    coverageAmount: number;
    currency: string;
    purchasedAt: string;
    coverageStartsAt: string | null;
    coverageEndsAt: string | null;
    planName: string;
    investor: {
      id: string;
      name: string | null;
      email: string;
      phoneNumber: string | null;
    };
    insuredProduct: {
      type: "INVESTMENT" | "SAVINGS" | "UNKNOWN";
      id: string | null;
      name: string;
    };
  };
};
