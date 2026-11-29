import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  User,
  Wallet,
  ShieldCheck,
  FileText,
  Landmark,
  LineChart,
  Settings,
  BadgeCheck,
  Users,
  SearchCheck,
  ClipboardList,
  Activity,
  Briefcase,
  Building2,
  ScrollText,
  BarChart3,
  CircleDollarSign,
  UserCog,
  Layers,
  TrendingUp,
  Banknote,
  LifeBuoy,
  Gift,
  HardDrive,
  FileClock,
} from "lucide-react";

export type DashboardRole = "USER" | "MODERATOR" | "ADMIN" | "SUPER_ADMIN";

export type DashboardNavLink = {
  name: string;
  href: string;
  icon: LucideIcon;
};

export type DashboardNavSection = {
  title: string;
  links: DashboardNavLink[];
};

export type DashboardMenuMatch = {
  sectionTitle: string;
  link: DashboardNavLink;
};

export const DASHBOARD_MENU = {
  USER: [
    {
      title: "Overview",
      links: [
        {
          name: "Dashboard",
          href: "/account/dashboard/user",
          icon: LayoutDashboard,
        },
        // {
        //   name: "Asset Price Checker",
        //   href: "/account/dashboard/user/asset-checker",
        //   icon: SearchCheck,
        // },
      ],
    },
    {
      title: "Portfolio",
      links: [
        {
          name: "Investment Profile",
          href: "/account/dashboard/user/investment-profile",
          icon: User,
        },
        {
          name: "Manage Investments",
          href: "/account/dashboard/user/investment-orders",
          icon: ClipboardList,
        },
        {
          name: "Personal Savings",
          href: "/account/dashboard/user/savings",
          icon: Briefcase,
        },
        {
          name: "Insurance Center",
          href: "/account/dashboard/user/insurance",
          icon: ShieldCheck,
        },
        {
          name: "Performance & Analytics",
          href: "/account/dashboard/user/performance",
          icon: LineChart,
        },
      ],
    },
    {
      title: "Payouts",
      links: [
        {
          name: "Withdrawals",
          href: "/account/dashboard/user/withdrawals",
          icon: Wallet,
        },

        {
          name: "Payment Info",
          href: "/account/dashboard/user/payment-info",
          icon: Landmark,
        },
        {
          name: "Transaction History",
          href: "/account/dashboard/user/transactions",
          icon: CircleDollarSign,
        },
      ],
    },
    {
      title: "Communication",
      links: [
        {
          name: "Support Center",
          href: "/account/dashboard/user/support",
          icon: LifeBuoy,
        },
      ],
    },
    {
      title: "Verification",
      links: [
        {
          name: "Identity Verification",
          href: "/account/dashboard/user/kyc",
          icon: BadgeCheck,
        },
      ],
    },
    {
      title: "Account",
      links: [
        {
          name: "Profile",
          href: "/account/dashboard/profile",
          icon: User,
        },
        {
          name: "Settings",
          href: "/account/dashboard/settings",
          icon: Settings,
        },
      ],
    },
  ],

  MODERATOR: [
    {
      title: "Overview",
      links: [
        {
          name: "Dashboard",
          href: "/account/dashboard/moderator",
          icon: LayoutDashboard,
        },
      ],
    },
    {
      title: "Review Queue",
      links: [
        {
          name: "KYC Reviews",
          href: "/account/dashboard/moderator/kyc-documents",
          icon: SearchCheck,
        },
        {
          name: "Investment Orders",
          href: "/account/dashboard/moderator/investment-orders",
          icon: ClipboardList,
        },
        {
          name: "Testimonials",
          href: "/account/dashboard/moderator/testimonies",
          icon: FileText,
        },
      ],
    },
    {
      title: "Monitoring",
      links: [
        {
          name: "Audit Logs",
          href: "/account/dashboard/moderator/audit-logs",
          icon: ScrollText,
        },
        {
          name: "Activity Feed",
          href: "/account/dashboard/moderator/activity",
          icon: Activity,
        },
      ],
    },
    {
      title: "Account",
      links: [
        {
          name: "Profile",
          href: "/account/dashboard/moderator/profile",
          icon: User,
        },
        {
          name: "Settings",
          href: "/account/dashboard/moderator/settings",
          icon: Settings,
        },
      ],
    },
    {
      title: "Communication",
      links: [
        {
          name: "Support Center",
          href: "/account/dashboard/user/support",
          icon: LifeBuoy,
        },
        {
          name: "Support Inbox",
          href: "/account/dashboard/admin/support",
          icon: LifeBuoy,
        },
      ],
    },
  ],

  ADMIN: [
    {
      title: "Overview",
      links: [
        {
          name: "Dashboard",
          href: "/account/dashboard/admin",
          icon: LayoutDashboard,
        },
        {
          name: "Analytics",
          href: "/account/dashboard/admin/analytics",
          icon: BarChart3,
        },
      ],
    },
    {
      title: "Operations",
      links: [
        {
          name: "Users",
          href: "/account/dashboard/admin/users",
          icon: Users,
        },
        {
          name: "Investor Profiles",
          href: "/account/dashboard/admin/investors",
          icon: Briefcase,
        },
        {
          name: "Investment Accounts",
          href: "/account/dashboard/admin/investment-accounts",
          icon: CircleDollarSign,
        },
        {
          name: "Savings Accounts",
          href: "/account/dashboard/admin/savings-accounts",
          icon: Briefcase,
        },
        {
          name: "Investment Orders",
          href: "/account/dashboard/admin/investment-orders",
          icon: ClipboardList,
        },

        {
          name: "Accounting History",
          href: "/account/dashboard/admin/history",
          icon: CircleDollarSign,
        },
      ],
    },
    {
      title: "Payment Gateway",
      links: [
        {
          name: "Payment Methods",
          href: "/account/dashboard/admin/payment-methods",
          icon: Landmark,
        },
        {
          name: "Bank Info Requests",
          href: "/account/dashboard/admin/bank-info-requests",
          icon: CircleDollarSign,
        },
        {
          name: "Investment Payments",
          href: "/account/dashboard/admin/investment-payments",
          icon: CircleDollarSign,
        },
        {
          name: "Savings Payments",
          href: "/account/dashboard/admin/savings-payments",
          icon: CircleDollarSign,
        },
      ],
    },
    {
      title: "Financial",
      links: [
        {
          name: "Adjustments",
          href: "/account/dashboard/admin/adjustments",
          icon: CircleDollarSign,
        },
        {
          name: "Funding Intents",
          href: "/account/dashboard/admin/funding-intents",
          icon: Wallet,
        },

        {
          name: "Deposits",
          href: "/account/dashboard/admin/deposits",
          icon: CircleDollarSign,
        },
        {
          name: "Insurance Management",
          href: "/account/dashboard/admin/insurance",
          icon: ShieldCheck,
        },
        {
          name: "Transactions",
          href: "/account/dashboard/admin/transactions",
          icon: CircleDollarSign,
        },
      ],
    },
    {
      title: "Payouts",
      links: [
        {
          name: "Withdrawals",
          href: "/account/dashboard/admin/Withdrawals",
          icon: CircleDollarSign,
        },
      ],
    },
    {
      title: "Investment Catalog",
      links: [
        {
          name: "Investment Products",
          href: "/account/dashboard/admin/investment-products",
          icon: TrendingUp,
        },
        {
          name: "Investment Plans",
          href: "/account/dashboard/admin/investment-plans",
          icon: Layers,
        },
        {
          name: "Savings Products",
          href: "/account/dashboard/admin/savings-products",
          icon: TrendingUp,
        },
      ],
    },
    {
      title: "Content & Compliance",
      links: [
        {
          name: "Testimonials",
          href: "/account/dashboard/admin/testimonies",
          icon: FileText,
        },
        // {
        //   name: "Audit Logs",
        //   href: "/account/dashboard/admin/audit-logs",
        //   icon: ScrollText,
        // },
        {
          name: "Promotions & Offers",
          href: "/account/dashboard/admin/promotions",
          icon: Gift,
        },
      ],
    },
    {
      title: "Communication",
      links: [
        {
          name: "Support Inbox",
          href: "/account/dashboard/admin/support",
          icon: LifeBuoy,
        },
      ],
    },
    {
      title: "System",
      links: [
        {
          name: "Profile",
          href: "/account/dashboard/profile",
          icon: User,
        },
        {
          name: "Settings",
          href: "/account/dashboard/settings",
          icon: Settings,
        },
      ],
    },
  ],

  SUPER_ADMIN: [
    {
      title: "Executive Overview",
      links: [
        {
          name: "Dashboard",
          href: "/account/dashboard/super-admin",
          icon: LayoutDashboard,
        },
        {
          name: "Platform Analytics",
          href: "/account/dashboard/super-admin/analytics",
          icon: BarChart3,
        },
        {
          name: "System Health",
          href: "/account/dashboard/super-admin/system-health",
          icon: Activity,
        },
        {
          name: "Storage Usage",
          href: "/account/dashboard/super-admin/storage",
          icon: HardDrive,
        },
      ],
    },
    {
      title: "Administration",
      links: [
        {
          name: "Admins",
          href: "/account/dashboard/super-admin/admins",
          icon: UserCog,
        },
        {
          name: "Moderators",
          href: "/account/dashboard/super-admin/moderators",
          icon: ShieldCheck,
        },
        {
          name: "Users",
          href: "/account/dashboard/super-admin/users",
          icon: Users,
        },
      ],
    },
    {
      title: "Platform Control",
      links: [
        {
          name: "Investor Profiles",
          href: "/account/dashboard/super-admin/investors",
          icon: Briefcase,
        },
        {
          name: "Investment Accounts",
          href: "/account/dashboard/super-admin/investment-accounts",
          icon: Wallet,
        },
        {
          name: "Savings Accounts",
          href: "/account/dashboard/super-admin/savings-accounts",
          icon: Banknote,
        },
        {
          name: "Investment Orders",
          href: "/account/dashboard/super-admin/investment-orders",
          icon: ClipboardList,
        },

        {
          name: "Management Team",
          href: "/account/dashboard/super-admin/management",
          icon: Building2,
        },
      ],
    },
    {
      title: "Financial",
      links: [
        {
          name: "Funding Intents",
          href: "/account/dashboard/super-admin/funding-intents",
          icon: Wallet,
        },
        {
          name: "Payment Methods",
          href: "/account/dashboard/super-admin/payment-methods",
          icon: Landmark,
        },
        {
          name: "Transactions",
          href: "/account/dashboard/super-admin/transactions",
          icon: CircleDollarSign,
        },
      ],
    },
    {
      title: "Payouts",
      links: [
        {
          name: "Withdrawals",
          href: "/account/dashboard/super-admin/withdrawals",
          icon: CircleDollarSign,
        },
        {
          name: "Deposits",
          href: "/account/dashboard/super-admin/deposits",
          icon: CircleDollarSign,
        },
      ],
    },
    {
      title: "Investment Catalog",
      links: [
        {
          name: "Investment Products",
          href: "/account/dashboard/super-admin/investments",
          icon: TrendingUp,
        },
        {
          name: "Investment Plans",
          href: "/account/dashboard/super-admin/investment-plans",
          icon: Layers,
        },
        {
          name: "Savings Products",
          href: "/account/dashboard/super-admin/savings-products",
          icon: CircleDollarSign,
        },
      ],
    },
    {
      title: "Compliance & Logs",
      links: [
        {
          name: "Audit Logs",
          href: "/account/dashboard/super-admin/audit-logs",
          icon: ScrollText,
        },
        {
          name: "KYC Reviews",
          href: "/account/dashboard/super-admin/kyc-reviews",
          icon: BadgeCheck,
        },
      ],
    },
    {
      title: "Communication",
      links: [
        {
          name: "Support Inbox",
          href: "/account/dashboard/super-admin/support",
          icon: LifeBuoy,
        },
      ],
    },
    {
      title: "System",
      links: [
        {
          name: "Profile",
          href: "/account/dashboard/super-admin/profile",
          icon: User,
        },
        {
          name: "Settings",
          href: "/account/dashboard/super-admin/settings",
          icon: Settings,
        },
      ],
    },
  ],
} as const satisfies Record<DashboardRole, DashboardNavSection[]>;

export const getDashboardMenu = (role: DashboardRole): DashboardNavSection[] =>
  DASHBOARD_MENU[role] as DashboardNavSection[];

export function normalizeDashboardPath(value: string) {
  return value === "/" ? "/" : value.replace(/\/+$/, "");
}

export function getBestDashboardMenuMatch(
  pathname: string,
  role: DashboardRole,
): DashboardMenuMatch | null {
  const currentPath = normalizeDashboardPath(pathname);
  let bestMatch: DashboardMenuMatch | null = null;
  let bestLength = -1;

  for (const section of getDashboardMenu(role)) {
    for (const link of section.links) {
      const href = normalizeDashboardPath(link.href);
      const isExactOrNested =
        currentPath === href || currentPath.startsWith(`${href}/`);

      if (isExactOrNested && href.length > bestLength) {
        bestMatch = { sectionTitle: section.title, link };
        bestLength = href.length;
      }
    }
  }

  return bestMatch;
}
