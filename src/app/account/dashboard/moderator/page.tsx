import { DashboardOverviewShell } from "@/app/account/dashboard/_components/DashboardOverviewShell";
import { getDashboardOverviewByHref } from "@/lib/services/dashboard/dashboardOverviewService";

export default async function ModeratorDashboardPage() {
  const overview = await getDashboardOverviewByHref(
    "/account/dashboard/moderator",
  );

  return <DashboardOverviewShell {...overview} />;
}
