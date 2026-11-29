import { createNotification } from "@/lib/notifications/createNotification";

export async function ensureInsuranceFeatureAnnouncement(userId: string) {
  return createNotification({
    userId,
    event: "SYSTEM",
    title: "Introducing Financial Protection",
    message:
      "You can now add an insurance protection package to eligible investment and savings orders. Explore the new feature to learn more.",
    link: "/account/dashboard/user/insurance",
    key: `INSURANCE_FEATURE_LAUNCH:${userId}`,
    metadata: {
      dashboardNoticeKind: "INSURANCE_FEATURE_LAUNCH",
    },
  });
}
