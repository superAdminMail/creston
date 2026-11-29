import { redirect, notFound } from "next/navigation";

import { InsurancePlanStatus } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/getCurrentUser";
import UserInsurancePlansClient from "../_components/UserInsurancePlansClient";

export const dynamic = "force-dynamic";

type ProductType = "INVESTMENT_ORDER" | "SAVINGS_ACCOUNT";

type SearchParams = {
  productType?: string;
  productId?: string;
};

type InsurancePlansPageProps = {
  searchParams: Promise<SearchParams>;
};

function isProductType(value: string): value is ProductType {
  return value === "INVESTMENT_ORDER" || value === "SAVINGS_ACCOUNT";
}

export default async function InsurancePlansPage({
  searchParams,
}: InsurancePlansPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/auth/login");
  }

  const params = await searchParams;

  const productType = params.productType;
  const productId = params.productId;

  if (!productType || !isProductType(productType) || !productId) {
    notFound();
  }

  const plans = await prisma.insurancePlan.findMany({
    where: {
      status: InsurancePlanStatus.ACTIVE,
      productTypes: {
        has: productType,
      },
    },
    include: {
      provider: true,
      termsFile: true,
    },
    orderBy: [
      {
        sortOrder: "asc",
      },
      {
        createdAt: "desc",
      },
    ],
  });

  const serializedPlans = plans.map((plan) => ({
    id: plan.id,
    name: plan.name,
    slug: plan.slug,
    description: plan.description,

    provider: plan.provider
      ? {
          id: plan.provider.id,
          name: plan.provider.name,
          country: plan.provider.country,
          website: plan.provider.website,
        }
      : null,

    providerName: plan.providerName,

    productTypes: plan.productTypes,
    premiumCalculation: plan.premiumCalculation,

    fixedPremium: plan.fixedPremium?.toString() ?? null,
    premiumRate: plan.premiumRate?.toString() ?? null,
    minimumPremium: plan.minimumPremium?.toString() ?? null,
    maximumPremium: plan.maximumPremium?.toString() ?? null,

    minimumEligibleAmount: plan.minimumEligibleAmount?.toString() ?? null,
    maximumEligibleAmount: plan.maximumEligibleAmount?.toString() ?? null,

    coverageDuration: plan.coverageDuration,
    coverageDurationDays: plan.coverageDurationDays,

    currency: plan.currency,

    benefits: plan.benefits,
    exclusions: plan.exclusions,
    terms: plan.terms,
    termsVersion: plan.termsVersion,

    policyDocument: plan.termsFile
      ? {
          id: plan.termsFile.id,
          fileName: plan.termsFile.fileName,
          originalName: plan.termsFile.originalName,
          url: plan.termsFile.url,
          mimeType: plan.termsFile.mimeType,
        }
      : null,

    createdAt: plan.createdAt.toISOString(),
  }));

  return (
    <UserInsurancePlansClient
      plans={serializedPlans}
      productType={productType}
      productId={productId}
    />
  );
}
