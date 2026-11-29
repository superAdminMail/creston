import { Wallet, ShieldCheck, Clock3 } from "lucide-react";

type InsuranceOverviewStatsProps = {
  total: number;
  activePolicies: number;
  pendingPolicies: number;
};

export default function InsuranceOverviewStats({
  total,
  activePolicies,
  pendingPolicies,
}: InsuranceOverviewStatsProps) {
  return (
    <section className="grid gap-4 sm:grid-cols-3">
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
            Total products
          </span>

          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <Wallet size={18} />
          </div>
        </div>

        <p className="mt-3 text-2xl font-semibold tabular-nums text-slate-950 dark:text-white">
          {total}
        </p>

        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Investments and savings accounts
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
            Active coverage
          </span>

          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
            <ShieldCheck size={18} />
          </div>
        </div>

        <p className="mt-3 text-2xl font-semibold tabular-nums text-slate-950 dark:text-white">
          {activePolicies}
        </p>

        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Issued and active policies
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
            Awaiting completion
          </span>

          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
            <Clock3 size={18} />
          </div>
        </div>

        <p className="mt-3 text-2xl font-semibold tabular-nums text-slate-950 dark:text-white">
          {pendingPolicies}
        </p>

        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Policies pending payment or issuance
        </p>
      </div>
    </section>
  );
}
