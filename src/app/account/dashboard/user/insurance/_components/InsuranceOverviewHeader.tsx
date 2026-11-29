import { ShieldCheck } from "lucide-react";

type InsuranceOverviewHeaderProps = {
  activePolicies: number;
};

export default function InsuranceOverviewHeader({
  activePolicies,
}: InsuranceOverviewHeaderProps) {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-8">
      <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-sky-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-blue-500/10 blur-3xl" />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
            <ShieldCheck size={23} />
          </div>

          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-sky-600 dark:text-sky-400">
            Insurance centre
          </p>

          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
            Protect what you&apos;re building.
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-400 sm:text-base">
            Keep track of insurance attached to your investments and savings.
            View your coverage status and policy information in one place.
          </p>
        </div>

        <div className="relative flex shrink-0 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-sky-600 shadow-sm dark:bg-slate-800 dark:text-sky-400">
            <ShieldCheck size={25} />
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Active policies
            </p>

            <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-950 dark:text-white">
              {activePolicies}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
