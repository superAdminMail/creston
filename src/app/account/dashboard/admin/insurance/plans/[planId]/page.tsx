import { notFound } from "next/navigation";

import { prisma } from "@/lib/prisma";
import {
  insurancePlanDetailsSelect,
  mapInsurancePlanToDTO,
} from "@/lib/mappers/insurance/insurance-plan.mapper";
import { requireDashboardRoleAccess } from "@/lib/permissions/requireDashboardRoleAccess";
import InsurancePlanDetailsClient from "../_components/InsurancePlanDetailsClient";

type InsurancePlanDetailsPageProps = {
  params: Promise<{
    planId: string;
  }>;
};

export default async function InsurancePlanDetailsPage({
  params,
}: InsurancePlanDetailsPageProps) {
  await requireDashboardRoleAccess(["ADMIN", "SUPER_ADMIN"]);

  const { planId } = await params;

  const plan = await prisma.insurancePlan.findUnique({
    where: {
      id: planId,
    },
    select: insurancePlanDetailsSelect,
  });

  if (!plan) {
    notFound();
  }

  const activePolicyCount = await prisma.insurancePolicy.count({
    where: {
      insurancePlanId: planId,
      status: "ACTIVE",
    },
  });

  const mappedPlan = mapInsurancePlanToDTO(plan);

  const planDTO = {
    ...mappedPlan,
    statistics: {
      ...mappedPlan.statistics,
      activePolicies: activePolicyCount,
    },
  };

  return <InsurancePlanDetailsClient plan={planDTO} />;
}
