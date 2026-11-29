import { Search } from "lucide-react";

type InsuranceOverviewEmptyStateProps = {
  hasProducts: boolean;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
};

export default function InsuranceOverviewEmptyState({
  hasProducts,
  hasActiveFilters,
  onClearFilters,
}: InsuranceOverviewEmptyStateProps) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-900 dark:text-slate-400">
        <Search size={21} />
      </div>

      <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
        {hasProducts
          ? "No matching products found"
          : "No products available yet"}
      </h3>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
        {hasProducts
          ? "Try another filter or search term to find the product you're looking for."
          : "Your eligible investment orders and savings accounts will appear here when they become available."}
      </p>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-5 text-sm font-semibold text-sky-600 transition hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
