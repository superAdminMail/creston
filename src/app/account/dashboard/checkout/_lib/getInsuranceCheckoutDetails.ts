import type {
  InsurancePaymentStatus,
  InsurancePolicyStatus,
  InsuranceProductType,
  Prisma,
} from "@/generated/prisma";

import { getCurrentUserId } from "@/lib/getCurrentUser";
import { prisma } from "@/lib/prisma";
import { getPublicPlatformPaymentMethodForCheckout } from "@/lib/services/platform-wallets/getPlatformWallets";
import { decimalToNumber } from "@/lib/services/investment/decimal";
import type { CheckoutFundingMethodType } from "@/lib/types/payments/checkout.types";

type InsuranceCheckoutPaymentMethod = {
  id: string;
  label: string;
  bankName: string | null;
  bankCode: string | null;
  accountName: string | null;
  reference: string | null;
  bankAddress: string | null;
  accountNumber: string | null;
  routingNumber: string | null;
  instructions: string | null;
  notes: string | null;
  walletAddress: string | null;
  currency: string;
};

export type InsuranceCheckoutDetails = {
  policy: {
    id: string;
    policyNumber: string;
    status: InsurancePolicyStatus;
    productType: InsuranceProductType;
    productName: string;
    planName: string;
    premiumAmount: number;
    coverageAmount: number;
    currency: string;
    purchasedAt: string;
    acceptedTermsVersion: string | null;
    termsAcceptedAt: string | null;
  };
  payment: {
    id: string;
    reference: string;
    amount: number;
    currency: string;
    status: InsurancePaymentStatus;
    createdAt: string;
    paidAt: string | null;
    paymentProvider: string | null;
    providerReference: string | null;
  } | null;
  paymentMethod: InsuranceCheckoutPaymentMethod | null;
  canPay: boolean;
  plan: {
    benefits: string[];
    exclusions: string[];
    terms: string[];
  };
};

function normalizeFundingMethodType(
  value: string | null | undefined,
): CheckoutFundingMethodType {
  if (value === "CRYPTO_PROVIDER") {
    return value;
  }

  return "BANK_TRANSFER";
}

function toStringList(value: Prisma.JsonValue | null | undefined): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is string => typeof item === "string");
}

function getSnapshotStringList(
  snapshot: Prisma.JsonValue | null,
  key: string,
): string[] {
  if (
    typeof snapshot !== "object" ||
    snapshot === null ||
    Array.isArray(snapshot)
  ) {
    return [];
  }

  return toStringList(snapshot[key] as Prisma.JsonValue);
}

export async function getInsuranceCheckoutDetails(
  policyId: string,
  fundingMethodType?: CheckoutFundingMethodType | null,
): Promise<InsuranceCheckoutDetails | null> {
  const userId = await getCurrentUserId();

  if (!userId) {
    return null;
  }

  const policy = await prisma.insurancePolicy.findFirst({
    where: {
      id: policyId,
      investorProfile: {
        userId,
      },
    },
    select: {
      id: true,
      policyNumber: true,
      status: true,
      premiumAmount: true,
      coverageAmount: true,
      currency: true,
      purchasedAt: true,
      acceptedTermsVersion: true,
      termsAcceptedAt: true,
      termsSnapshot: true,
      insurancePlan: {
        select: {
          name: true,
          benefits: true,
          exclusions: true,
          terms: true,
        },
      },
      investmentOrder: {
        select: {
          investmentPlan: {
            select: {
              name: true,
            },
          },
        },
      },
      savingsAccount: {
        select: {
          name: true,
          savingsProduct: {
            select: {
              name: true,
            },
          },
        },
      },
      payments: {
        orderBy: {
          createdAt: "desc",
        },
        take: 1,
        select: {
          id: true,
          reference: true,
          amount: true,
          currency: true,
          status: true,
          createdAt: true,
          paidAt: true,
          paymentProvider: true,
          providerReference: true,
        },
      },
    },
  });

  if (!policy) {
    return null;
  }

  const latestPayment = policy.payments[0] ?? null;

  const productType: InsuranceProductType = policy.investmentOrder
    ? "INVESTMENT_ORDER"
    : "SAVINGS_ACCOUNT";

  const productName = policy.investmentOrder
    ? policy.investmentOrder.investmentPlan.name
    : policy.savingsAccount
      ? `${policy.savingsAccount.name} - ${policy.savingsAccount.savingsProduct.name}`
      : null;

  if (!productName) {
    return null;
  }

  const canPay =
    policy.status === "PENDING_PAYMENT" &&
    latestPayment?.status === "INITIATED";

  let paymentMethod: InsuranceCheckoutPaymentMethod | null = null;

  if (canPay) {
    const selectedFundingMethod = normalizeFundingMethodType(fundingMethodType);

    const method = await getPublicPlatformPaymentMethodForCheckout({
      currency: policy.currency,
      preferredType:
        selectedFundingMethod === "CRYPTO_PROVIDER"
          ? "WALLET_ADDRESS"
          : "BANK_INFO",
    });

    paymentMethod = method
      ? {
          id: method.id,
          label: method.label,
          bankName: method.bankName,
          bankCode: method.bankCode,
          accountName: method.accountName,
          reference: method.reference,
          bankAddress: method.bankAddress,
          accountNumber: method.accountNumber,
          routingNumber: method.routingNumber,
          instructions: method.instructions,
          notes: method.notes,
          walletAddress: method.walletAddress,
          currency: method.currency ?? policy.currency,
        }
      : null;
  }

  const benefits = toStringList(policy.insurancePlan.benefits);
  const exclusions = toStringList(policy.insurancePlan.exclusions);
  const snapshotTerms = getSnapshotStringList(policy.termsSnapshot, "terms");
  const terms = toStringList(policy.insurancePlan.terms);

  return {
    policy: {
      id: policy.id,
      policyNumber: policy.policyNumber,
      status: policy.status,
      productType,
      productName,
      planName: policy.insurancePlan.name,
      premiumAmount: decimalToNumber(policy.premiumAmount),
      coverageAmount: decimalToNumber(policy.coverageAmount),
      currency: policy.currency,
      purchasedAt: policy.purchasedAt.toISOString(),
      acceptedTermsVersion: policy.acceptedTermsVersion,
      termsAcceptedAt: policy.termsAcceptedAt?.toISOString() ?? null,
    },
    payment: latestPayment
      ? {
          id: latestPayment.id,
          reference: latestPayment.reference,
          amount: decimalToNumber(latestPayment.amount),
          currency: latestPayment.currency,
          status: latestPayment.status,
          createdAt: latestPayment.createdAt.toISOString(),
          paidAt: latestPayment.paidAt?.toISOString() ?? null,
          paymentProvider: latestPayment.paymentProvider,
          providerReference: latestPayment.providerReference,
        }
      : null,
    paymentMethod,
    canPay,
    plan: {
      benefits,
      exclusions,
      terms: snapshotTerms.length > 0 ? snapshotTerms : terms,
    },
  };
}
