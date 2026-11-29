import { InsurancePlanStatus } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { requireDashboardRoleAccess } from "@/lib/permissions/requireDashboardRoleAccess";
import { decimalToNumber } from "@/lib/services/investment/decimal";
import InsurancePlansClient from "./_components/InsurancePlansClient";

export default async function AdminInsurancePlansPage() {
  await requireDashboardRoleAccess(["ADMIN", "SUPER_ADMIN"]);

  const plans = await prisma.insurancePlan.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      productTypes: true,
      premiumCalculation: true,
      fixedPremium: true,
      premiumRate: true,
      minimumPremium: true,
      maximumPremium: true,
      minimumEligibleAmount: true,
      maximumEligibleAmount: true,
      coverageDuration: true,
      coverageDurationDays: true,
      currency: true,
      status: true,
      sortOrder: true,
      createdAt: true,
      provider: {
        select: {
          name: true,
        },
      },
      _count: {
        select: {
          policies: true,
        },
      },
    },
  });

  const serializedPlans = plans.map((plan) => ({
    id: plan.id,
    name: plan.name,
    slug: plan.slug,
    description: plan.description,
    productTypes: plan.productTypes,
    premiumCalculation: plan.premiumCalculation,
    fixedPremium:
      plan.fixedPremium !== null ? decimalToNumber(plan.fixedPremium) : null,
    premiumRate:
      plan.premiumRate !== null ? decimalToNumber(plan.premiumRate) : null,
    minimumPremium:
      plan.minimumPremium !== null
        ? decimalToNumber(plan.minimumPremium)
        : null,
    maximumPremium:
      plan.maximumPremium !== null
        ? decimalToNumber(plan.maximumPremium)
        : null,
    minimumEligibleAmount:
      plan.minimumEligibleAmount !== null
        ? decimalToNumber(plan.minimumEligibleAmount)
        : null,
    maximumEligibleAmount:
      plan.maximumEligibleAmount !== null
        ? decimalToNumber(plan.maximumEligibleAmount)
        : null,
    coverageDuration: plan.coverageDuration,
    coverageDurationDays: plan.coverageDurationDays,
    currency: plan.currency,
    status: plan.status,
    sortOrder: plan.sortOrder,
    providerName: plan.provider?.name ?? null,
    policyCount: plan._count.policies,
    createdAt: plan.createdAt.toISOString(),
  }));

  const stats = {
    total: serializedPlans.length,
    active: serializedPlans.filter(
      (plan) => plan.status === InsurancePlanStatus.ACTIVE,
    ).length,
    draft: serializedPlans.filter(
      (plan) => plan.status === InsurancePlanStatus.DRAFT,
    ).length,
    inactive: serializedPlans.filter(
      (plan) => plan.status === InsurancePlanStatus.INACTIVE,
    ).length,
    archived: serializedPlans.filter(
      (plan) => plan.status === InsurancePlanStatus.ARCHIVED,
    ).length,
  };

  return <InsurancePlansClient plans={serializedPlans} stats={stats} />;
}
