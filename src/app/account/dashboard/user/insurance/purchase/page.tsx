import { notFound, redirect } from "next/navigation";

import {
  InsurancePolicyStatus,
  InsuranceProductType,
  InsurancePremiumCalculation,
} from "@/generated/prisma";
import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/getCurrentUser";
import type {
  InsurancePurchaseDTO,
  InsurancePurchasePlanDTO,
  InsurancePurchaseProductDTO,
} from "@/lib/types/insurance/user/insurance-purchase.dto";
import InsurancePurchaseClient from "../_components/InsurancePurchaseClient";

type SearchParams = {
  productType?: string;
  productId?: string;
  planId?: string;
};

type NumericValue = Prisma.Decimal | number | string | null;

type PremiumCalculationInput = {
  premiumCalculation: InsurancePremiumCalculation;
  fixedPremium: Prisma.Decimal | null;
  premiumRate: Prisma.Decimal | null;
  minimumPremium: Prisma.Decimal | null;
  maximumPremium: Prisma.Decimal | null;
};

const ACTIVE_POLICY_STATUSES: InsurancePolicyStatus[] = [
  "PENDING_PAYMENT",
  "PAYMENT_PROCESSING",
  "PENDING_ISSUANCE",
  "ACTIVE",
];

function isProductType(
  value: string | undefined,
): value is InsuranceProductType {
  return value === "INVESTMENT_ORDER" || value === "SAVINGS_ACCOUNT";
}

function toNumber(value: NumericValue): number {
  return Number(value ?? 0);
}

function toStringArray(value: Prisma.JsonValue | undefined): string[] {
  if (value === null || value === undefined) {
    return [];
  }

  if (typeof value === "string") {
    return value.trim() ? [value] : [];
  }

  if (Array.isArray(value)) {
    return value.flatMap((item) => toStringArray(item));
  }

  if (typeof value === "object") {
    return Object.values(value).flatMap((item) => toStringArray(item));
  }

  if (typeof value === "boolean") {
    return value ? ["Yes"] : ["No"];
  }

  return [String(value)];
}

function calculatePremium(
  plan: PremiumCalculationInput,
  eligibleAmount: number,
): number {
  let premium = 0;

  if (plan.premiumCalculation === "FIXED") {
    premium = toNumber(plan.fixedPremium);
  }

  if (plan.premiumCalculation === "PERCENTAGE") {
    premium = (eligibleAmount * toNumber(plan.premiumRate)) / 100;
  }

  if (plan.minimumPremium !== null) {
    premium = Math.max(premium, toNumber(plan.minimumPremium));
  }

  if (plan.maximumPremium !== null) {
    premium = Math.min(premium, toNumber(plan.maximumPremium));
  }

  return Number(premium.toFixed(2));
}

export default async function InsurancePurchasePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const userId = await getCurrentUserId();

  if (!userId) {
    redirect("/auth/login");
  }

  const params = await searchParams;

  const productType = params.productType;
  const productId = params.productId;
  const requestedPlanId = params.planId;

  if (!productId || !requestedPlanId || !isProductType(productType)) {
    notFound();
  }

  const profile = await prisma.investorProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!profile) {
    notFound();
  }

  let product: InsurancePurchaseProductDTO;

  if (productType === "INVESTMENT_ORDER") {
    const order = await prisma.investmentOrder.findFirst({
      where: {
        id: productId,
        investorProfileId: profile.id,
        status: "CONFIRMED",
        paidAt: { not: null },
      },
      select: {
        id: true,
        amount: true,
        amountPaid: true,
        currency: true,
        investmentPlan: {
          select: {
            name: true,
            durationDays: true,
          },
        },
        insurancePolicies: {
          where: {
            status: {
              in: ACTIVE_POLICY_STATUSES,
            },
          },
          select: { id: true },
          take: 1,
        },
      },
    });

    if (!order || toNumber(order.amountPaid) < toNumber(order.amount)) {
      notFound();
    }

    if (order.insurancePolicies.length > 0) {
      redirect("/account/dashboard/user/insurance");
    }

    product = {
      id: order.id,
      name: order.investmentPlan.name,
      amount: toNumber(order.amount),
      currency: order.currency,
      durationDays: order.investmentPlan.durationDays,
    };
  } else {
    const account = await prisma.savingsAccount.findFirst({
      where: {
        id: productId,
        investorProfileId: profile.id,
        status: "ACTIVE",
        OR: [
          {
            savingsFundingIntents: {
              some: {
                status: {
                  in: ["PAID", "CREDITED"],
                },
              },
            },
          },
          {
            transactions: {
              some: {
                type: "DEPOSIT",
              },
            },
          },
        ],
      },
      select: {
        id: true,
        name: true,
        balance: true,
        currency: true,
        savingsProduct: {
          select: {
            name: true,
          },
        },
        insurancePolicies: {
          where: {
            status: {
              in: ACTIVE_POLICY_STATUSES,
            },
          },
          select: { id: true },
          take: 1,
        },
      },
    });

    if (!account) {
      notFound();
    }

    if (account.insurancePolicies.length > 0) {
      redirect("/account/dashboard/user/insurance");
    }

    product = {
      id: account.id,
      name: account.name || account.savingsProduct.name,
      amount: toNumber(account.balance),
      currency: account.currency,
      durationDays: null,
    };
  }

  const plan = await prisma.insurancePlan.findFirst({
    where: {
      id: requestedPlanId,
      status: "ACTIVE",
      productTypes: {
        has: productType,
      },
      currency: product.currency,
      OR: [
        { providerId: null },
        {
          provider: {
            isActive: true,
          },
        },
      ],
    },
    include: {
      provider: {
        select: {
          name: true,
        },
      },
    },
  });

  if (!plan) {
    notFound();
  }

  const minimumEligibleAmount =
    plan.minimumEligibleAmount === null
      ? null
      : toNumber(plan.minimumEligibleAmount);

  const maximumEligibleAmount =
    plan.maximumEligibleAmount === null
      ? null
      : toNumber(plan.maximumEligibleAmount);

  if (
    minimumEligibleAmount !== null &&
    product.amount < minimumEligibleAmount
  ) {
    notFound();
  }

  if (
    maximumEligibleAmount !== null &&
    product.amount > maximumEligibleAmount
  ) {
    notFound();
  }

  if (plan.premiumCalculation === "PROVIDER_QUOTE") {
    notFound();
  }

  if (plan.premiumCalculation === "FIXED" && plan.fixedPremium === null) {
    notFound();
  }

  if (plan.premiumCalculation === "PERCENTAGE" && plan.premiumRate === null) {
    notFound();
  }

  if (plan.coverageDuration === "FIXED_DAYS" && !plan.coverageDurationDays) {
    notFound();
  }

  if (
    plan.coverageDuration === "MATCH_PRODUCT_DURATION" &&
    productType === "INVESTMENT_ORDER" &&
    !product.durationDays
  ) {
    notFound();
  }

  const selectedPlan: InsurancePurchasePlanDTO = {
    id: plan.id,
    name: plan.name,
    slug: plan.slug,
    description: plan.description,
    currency: plan.currency,
    premiumCalculation: plan.premiumCalculation,
    premiumAmount: calculatePremium(plan, product.amount),
    coverageDuration: plan.coverageDuration,
    coverageDurationDays: plan.coverageDurationDays,
    benefits: toStringArray(plan.benefits),
    exclusions: toStringArray(plan.exclusions),
    terms: toStringArray(plan.terms),
    termsVersion: plan.termsVersion,
    providerName: plan.provider?.name ?? null,
    minimumPremium:
      plan.minimumPremium === null ? null : toNumber(plan.minimumPremium),
    maximumPremium:
      plan.maximumPremium === null ? null : toNumber(plan.maximumPremium),
  };

  const purchaseData: InsurancePurchaseDTO = {
    productType,
    product,
    plans: [selectedPlan],
  };

  return (
    <InsurancePurchaseClient
      productType={purchaseData.productType}
      product={purchaseData.product}
      plans={purchaseData.plans}
      selectedPlanId={selectedPlan.id}
    />
  );
}
