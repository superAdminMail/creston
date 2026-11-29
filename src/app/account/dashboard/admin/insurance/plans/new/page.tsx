import { prisma } from "@/lib/prisma";
import { requireDashboardRoleAccess } from "@/lib/permissions/requireDashboardRoleAccess";
import InsurancePlanForm from "../_components/InsurancePlanForm";

export default async function NewInsurancePlanPage() {
  await requireDashboardRoleAccess(["ADMIN", "SUPER_ADMIN"]);

  const providers = await prisma.insuranceProvider.findMany({
    where: {
      isActive: true,
    },
    orderBy: {
      name: "asc",
    },
    select: {
      id: true,
      name: true,
      legalName: true,
      country: true,
    },
  });

  const serializedProviders = providers.map((provider) => ({
    id: provider.id,
    name: provider.name,
    legalName: provider.legalName,
    country: provider.country,
  }));

  return <InsurancePlanForm providers={serializedProviders} />;
}
