import type { FilterType } from "../_lib/insuranceOverview.types";

export const insuranceFilters: { label: string; value: FilterType }[] = [
  { label: "All", value: "ALL" },
  { label: "Investments", value: "INVESTMENTS" },
  { label: "Savings", value: "SAVINGS" },
  { label: "Insured", value: "INSURED" },
  { label: "Uninsured", value: "UNINSURED" },
  { label: "Pending", value: "PENDING" },
];

export const pendingPolicyStatuses = [
  "PENDING_PAYMENT",
  "PAYMENT_PROCESSING",
  "PENDING_ISSUANCE",
];

export const paymentRequiredStatuses = [
  "PENDING_PAYMENT",
  "PAYMENT_PROCESSING",
];
