import { insuranceFilters } from "./insuranceOverview.constants";
import type { FilterType } from "../_lib/insuranceOverview.types";

type InsuranceOverviewFiltersProps = {
  activeFilter: FilterType;
  onFilterChange: (filter: FilterType) => void;
  counts: Record<FilterType, number>;
};

export default function InsuranceOverviewFilters({
  activeFilter,
  onFilterChange,
  counts,
}: InsuranceOverviewFiltersProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {insuranceFilters.map((filter) => {
        const isActive = activeFilter === filter.value;

        return (
          <button
            key={filter.value}
            type="button"
            onClick={() => onFilterChange(filter.value)}
            aria-pressed={isActive}
            className={`inline-flex shrink-0 items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition ${
              isActive
                ? "border-sky-600 bg-sky-600 text-white shadow-sm"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-900"
            }`}
          >
            {filter.label}

            <span
              className={`rounded-md px-1.5 py-0.5 text-xs tabular-nums ${
                isActive
                  ? "bg-white/15 text-white"
                  : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
              }`}
            >
              {counts[filter.value]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
