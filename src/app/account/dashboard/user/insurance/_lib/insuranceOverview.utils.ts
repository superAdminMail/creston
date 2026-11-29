import {
  paymentRequiredStatuses,
  pendingPolicyStatuses,
} from "../_components/insuranceOverview.constants";

import type {
  FilterType,
  InsuranceItem,
  InvestmentOrder,
  Policy,
  SavingsAccount,
} from "./insuranceOverview.types";

export function formatInsuranceCurrency(
  amount: number,
  currency: string,
): string {
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

export function getInvestmentInsuranceItem(
  order: InvestmentOrder,
): InsuranceItem {
  return {
    id: order.id,
    type: "INVESTMENT",
    name: order.planName,
    subtitle: "Investment order",
    amount: order.amount,
    currency: order.currency,
    status: order.status,
    createdAt: order.createdAt,
    isEligible: order.isEligible,
    eligibilityMessage: order.eligibilityMessage,
    policy: order.policy,
  };
}

export function getSavingsInsuranceItem(
  account: SavingsAccount,
): InsuranceItem {
  return {
    id: account.id,
    type: "SAVINGS",
    name: account.name,
    subtitle: account.productName,
    amount: account.balance,
    currency: account.currency,
    status: account.status,
    createdAt: account.createdAt,
    isEligible: account.isEligible,
    eligibilityMessage: account.eligibilityMessage,
    policy: account.policy,
  };
}

export function getInsuranceItems(
  investmentOrders: InvestmentOrder[],
  savingsAccounts: SavingsAccount[],
): InsuranceItem[] {
  return [
    ...investmentOrders.map(getInvestmentInsuranceItem),
    ...savingsAccounts.map(getSavingsInsuranceItem),
  ].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function isPolicyPending(policy: Policy | null): boolean {
  return policy !== null && pendingPolicyStatuses.includes(policy.status);
}

export function requiresInsurancePayment(policy: Policy | null): boolean {
  return policy !== null && paymentRequiredStatuses.includes(policy.status);
}

export function filterInsuranceItems(
  items: InsuranceItem[],
  filter: FilterType,
): InsuranceItem[] {
  switch (filter) {
    case "INVESTMENTS":
      return items.filter((item) => item.type === "INVESTMENT");

    case "SAVINGS":
      return items.filter((item) => item.type === "SAVINGS");

    case "INSURED":
      return items.filter((item) => item.policy?.status === "ACTIVE");

    case "UNINSURED":
      return items.filter((item) => item.policy === null);

    case "PENDING":
      return items.filter((item) => isPolicyPending(item.policy));

    default:
      return items;
  }
}
