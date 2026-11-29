"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

import InsuranceOverviewHeader from "./InsuranceOverviewHeader";
import InsuranceOverviewStats from "./InsuranceOverviewStats";
import InsuranceOverviewFilters from "./InsuranceOverviewFilters";
import InsuranceOverviewEmptyState from "./InsuranceOverviewEmptyState";
import InsuranceProductCard from "./InsuranceProductCard";

import {
  filterInsuranceItems,
  getInsuranceItems,
  isPolicyPending,
} from "../_lib/insuranceOverview.utils";

import type {
  FilterType,
  InsuranceOverviewClientProps,
} from "../_lib/insuranceOverview.types";

export function InsuranceOverviewClient({
  investmentOrders,
  savingsAccounts,
}: InsuranceOverviewClientProps) {
  const [activeFilter, setActiveFilter] = useState<FilterType>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const items = useMemo(
    () => getInsuranceItems(investmentOrders, savingsAccounts),
    [investmentOrders, savingsAccounts],
  );

  const counts = useMemo<Record<FilterType, number>>(
    () => ({
      ALL: items.length,
      INVESTMENTS: items.filter((item) => item.type === "INVESTMENT").length,
      SAVINGS: items.filter((item) => item.type === "SAVINGS").length,
      INSURED: items.filter((item) => item.policy?.status === "ACTIVE").length,
      UNINSURED: items.filter((item) => item.policy === null).length,
      PENDING: items.filter((item) => isPolicyPending(item.policy)).length,
    }),
    [items],
  );

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matchingItems = items.filter((item) => {
      if (!query) return true;

      return (
        item.name.toLowerCase().includes(query) ||
        item.subtitle.toLowerCase().includes(query) ||
        item.policy?.policyNumber.toLowerCase().includes(query)
      );
    });

    return filterInsuranceItems(matchingItems, activeFilter);
  }, [items, activeFilter, searchQuery]);

  function clearFilters() {
    setActiveFilter("ALL");
    setSearchQuery("");
  }

  return (
    <div className="space-y-7">
      <InsuranceOverviewHeader activePolicies={counts.INSURED} />

      <InsuranceOverviewStats
        total={counts.ALL}
        activePolicies={counts.INSURED}
        pendingPolicies={counts.PENDING}
      />

      <section className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-950 dark:text-white">
              Your insured products
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Manage and review the insurance status of your products.
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search products or policies"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/10 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
            />
          </div>
        </div>

        <InsuranceOverviewFilters
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
          counts={counts}
        />

        {filteredItems.length > 0 ? (
          <div className="grid gap-4 xl:grid-cols-2">
            {filteredItems.map((item) => (
              <InsuranceProductCard
                key={`${item.type}-${item.id}`}
                item={item}
              />
            ))}
          </div>
        ) : (
          <InsuranceOverviewEmptyState
            hasProducts={items.length > 0}
            hasActiveFilters={activeFilter !== "ALL" || Boolean(searchQuery)}
            onClearFilters={clearFilters}
          />
        )}
      </section>
    </div>
  );
}
