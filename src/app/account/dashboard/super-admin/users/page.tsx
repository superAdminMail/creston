import { DashboardUserDirectory } from "../../_components/DashboardUserDirectory";
import { getSiteConfigurationCached } from "@/lib/site/getSiteConfigurationCached";
import { getDashboardUserDirectoryByHref } from "@/lib/services/dashboard/dashboardUserDirectoryService";

export default async function SuperAdminUsersPage() {
  const [site, data] = await Promise.all([
    getSiteConfigurationCached(),
    getDashboardUserDirectoryByHref("/account/dashboard/super-admin/users"),
  ]);

  return (
    <DashboardUserDirectory
      badgeLabel={`${site?.siteName?.trim() || "Company"} Super Admin`}
      title="User Management"
      description="Review user accounts, monitor verification progress, and inspect savings and investment activity from a live administrative control center."
      cardTitle="Users"
      cardDescription="Dynamic user records available to the super admin team."
      searchPlaceholder="Search users by name, email, role, or joined date..."
      siteName={site?.siteName?.trim() || "Company"}
      users={data.users}
      stats={data.stats}
      canSuspendUsers
      showMigrationControls
      canManageRoles
    />
  );
}
