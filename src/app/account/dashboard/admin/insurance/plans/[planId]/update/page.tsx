import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  insurancePlanDetailsSelect,
  mapInsurancePlanToDTO,
} from "@/lib/mappers/insurance/insurance-plan.mapper";
import InsurancePlanUpdateForm from "../../_components/InsurancePlanUpdateForm";

type PageProps = {
  params: Promise<{ planId: string }>;
};

export default async function EditInsurancePlanPage({ params }: PageProps) {
  const { planId } = await params;

  const [plan, providers] = await Promise.all([
    prisma.insurancePlan.findUnique({
      where: { id: planId },
      select: insurancePlanDetailsSelect,
    }),
    prisma.insuranceProvider.findMany({
      where: {
        isActive: true,
      },
      orderBy: {
        name: "asc",
      },
      select: {
        id: true,
        name: true,
      },
    }),
  ]);

  if (!plan) {
    notFound();
  }

  const mappedPlan = mapInsurancePlanToDTO(plan);

  return (
    <InsurancePlanUpdateForm
      plan={{
        id: plan.id,
        name: plan.name,
        slug: plan.slug,
        description: plan.description,
        providerId: plan.provider?.id ?? "",
        providerName: plan.providerName ?? "",
        sortOrder: plan.sortOrder,
        productTypes: plan.productTypes,
        premiumCalculation: plan.premiumCalculation,
        fixedPremium: plan.fixedPremium?.toNumber() ?? null,
        premiumRate: plan.premiumRate?.toNumber() ?? null,
        minimumPremium: plan.minimumPremium?.toNumber() ?? null,
        maximumPremium: plan.maximumPremium?.toNumber() ?? null,
        currency: plan.currency,
        minimumEligibleAmount: plan.minimumEligibleAmount?.toNumber() ?? null,
        maximumEligibleAmount: plan.maximumEligibleAmount?.toNumber() ?? null,
        coverageDuration: plan.coverageDuration,
        coverageDurationDays: plan.coverageDurationDays,
        benefits: mappedPlan.benefits,
        exclusions: mappedPlan.exclusions,
        terms: mappedPlan.terms.items,
        termsVersion: plan.termsVersion ?? "",
        termsFileAssetId: plan.termsFileAssetId,
        termsFileUrl: plan.termsFile?.url ?? null,
      }}
      providers={providers}
    />
  );
}
