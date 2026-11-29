import { Skeleton } from "@/components/ui/skeleton";

const SURFACE =
  "rounded-2xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-slate-900";

const SHIMMER = "animate-pulse bg-slate-200 dark:bg-slate-700/60";

function WelcomeSkeleton() {
  return (
    <section className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
      <div className="space-y-3">
        <Skeleton className={`h-7 w-44 rounded-full ${SHIMMER}`} />
        <Skeleton
          className={`h-10 w-64 max-w-full rounded-xl sm:w-80 ${SHIMMER}`}
        />
        <div className="space-y-2">
          <Skeleton
            className={`h-4 w-full max-w-2xl rounded-full ${SHIMMER}`}
          />
          <Skeleton className={`h-4 w-3/4 max-w-xl rounded-full ${SHIMMER}`} />
        </div>
      </div>

      <Skeleton className={`h-12 w-56 rounded-xl ${SHIMMER}`} />
    </section>
  );
}

function NoticeSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className={`h-4 w-48 max-w-full rounded-full ${SHIMMER}`} />
        <Skeleton className={`h-3 w-full max-w-xl rounded-full ${SHIMMER}`} />
      </div>
      <Skeleton className={`h-9 w-32 shrink-0 rounded-lg ${SHIMMER}`} />
    </div>
  );
}

function AccountOverviewSkeleton() {
  return (
    <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_1.35fr]">
      <div className="relative overflow-hidden rounded-2xl bg-slate-200 p-5 dark:bg-slate-800 sm:p-7">
        <div className="space-y-4">
          <Skeleton className={`h-4 w-32 ${SHIMMER}`} />
          <Skeleton className={`h-10 w-48 max-w-full ${SHIMMER}`} />
          <Skeleton className={`h-4 w-full max-w-sm ${SHIMMER}`} />
        </div>
        <Skeleton
          className={`absolute right-6 top-6 h-12 w-12 rounded-xl ${SHIMMER}`}
        />
      </div>

      <div className={`${SURFACE} flex flex-col justify-between p-5 sm:p-6`}>
        <div className="space-y-2">
          <Skeleton className={`h-6 w-36 rounded-lg ${SHIMMER}`} />
          <Skeleton className={`h-4 w-64 max-w-full rounded-full ${SHIMMER}`} />
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 2 }).map((_, index) => (
            <div
              key={index}
              className="flex min-h-32 flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-slate-800/70"
            >
              <Skeleton className={`h-5 w-5 rounded-md ${SHIMMER}`} />
              <div className="space-y-2">
                <Skeleton className={`h-4 w-32 rounded-full ${SHIMMER}`} />
                <Skeleton
                  className={`h-3 w-40 max-w-full rounded-full ${SHIMMER}`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function PortfolioSkeleton() {
  return (
    <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <div className={`${SURFACE} p-5 sm:p-6`}>
        <div className="space-y-2">
          <Skeleton className={`h-6 w-44 rounded-lg ${SHIMMER}`} />
          <Skeleton className={`h-4 w-full max-w-sm rounded-full ${SHIMMER}`} />
        </div>

        <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:justify-around">
          <div className="flex h-40 w-40 shrink-0 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-800">
            <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white dark:bg-slate-900">
              <Skeleton className={`h-5 w-20 rounded-full ${SHIMMER}`} />
              <Skeleton className={`mt-2 h-3 w-16 rounded-full ${SHIMMER}`} />
            </div>
          </div>

          <div className="w-full max-w-xs space-y-5">
            {Array.from({ length: 2 }).map((_, index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-2">
                  <Skeleton className={`h-3 w-3 rounded-full ${SHIMMER}`} />
                  <Skeleton className={`h-4 w-28 rounded-full ${SHIMMER}`} />
                </div>
                <Skeleton className={`h-4 w-20 rounded-full ${SHIMMER}`} />
              </div>
            ))}
            <div className="border-t border-slate-200 pt-3 dark:border-white/10">
              <Skeleton className={`h-4 w-full rounded-full ${SHIMMER}`} />
            </div>
          </div>
        </div>
      </div>

      <div className={`${SURFACE} p-5 sm:p-6`}>
        <div className="space-y-2">
          <Skeleton className={`h-6 w-44 rounded-lg ${SHIMMER}`} />
          <Skeleton className={`h-4 w-full max-w-sm rounded-full ${SHIMMER}`} />
        </div>

        <div className="mt-5 space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70"
            >
              <Skeleton
                className={`h-10 w-10 shrink-0 rounded-xl ${SHIMMER}`}
              />
              <div className="flex-1 space-y-2">
                <Skeleton className={`h-3 w-32 rounded-full ${SHIMMER}`} />
                <Skeleton
                  className={`h-4 w-40 max-w-full rounded-full ${SHIMMER}`}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 border-t border-slate-200 pt-4 dark:border-white/10">
          <Skeleton className={`h-4 w-36 rounded-full ${SHIMMER}`} />
        </div>
      </div>
    </section>
  );
}

function TransactionHistorySkeleton() {
  return (
    <section className={`${SURFACE} overflow-hidden p-4 sm:p-5`}>
      <div className="mb-6 flex items-center justify-between">
        <Skeleton className={`h-6 w-44 rounded-lg ${SHIMMER}`} />
      </div>

      <div className="space-y-3 md:hidden">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-[1.25rem] border border-slate-200 p-4 dark:border-white/10"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-3">
                <Skeleton className={`h-6 w-24 rounded-full ${SHIMMER}`} />
                <Skeleton
                  className={`h-4 w-40 max-w-full rounded-full ${SHIMMER}`}
                />
                <Skeleton className={`h-3 w-28 rounded-full ${SHIMMER}`} />
              </div>
              <Skeleton
                className={`h-4 w-24 shrink-0 rounded-full ${SHIMMER}`}
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Skeleton className={`h-3 w-12 rounded-full ${SHIMMER}`} />
                <Skeleton
                  className={`h-4 w-28 max-w-full rounded-full ${SHIMMER}`}
                />
              </div>
              <div className="space-y-2">
                <Skeleton className={`h-3 w-12 rounded-full ${SHIMMER}`} />
                <Skeleton className={`h-6 w-20 rounded-full ${SHIMMER}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="hidden overflow-hidden md:block">
        <div className="grid grid-cols-[0.8fr_1.5fr_1.5fr_1fr_1fr_1fr] gap-4 border-b border-slate-200 px-3 py-4 dark:border-white/10">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton
              key={index}
              className={`h-3 w-16 max-w-full rounded-full ${SHIMMER}`}
            />
          ))}
        </div>

        <div className="divide-y divide-slate-200 dark:divide-white/10">
          {Array.from({ length: 6 }).map((_, rowIndex) => (
            <div
              key={rowIndex}
              className="grid grid-cols-[0.8fr_1.5fr_1.5fr_1fr_1fr_1fr] items-center gap-4 px-3 py-5"
            >
              <Skeleton className={`h-6 w-20 rounded-full ${SHIMMER}`} />
              <Skeleton
                className={`h-4 w-full max-w-32 rounded-full ${SHIMMER}`}
              />
              <Skeleton
                className={`h-4 w-full max-w-36 rounded-full ${SHIMMER}`}
              />
              <Skeleton className={`h-4 w-20 rounded-full ${SHIMMER}`} />
              <Skeleton className={`h-6 w-20 rounded-full ${SHIMMER}`} />
              <Skeleton className={`h-4 w-24 rounded-full ${SHIMMER}`} />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-white/10">
        <Skeleton className={`h-4 w-32 rounded-full ${SHIMMER}`} />
        <div className="flex gap-2">
          <Skeleton className={`h-9 w-9 rounded-lg ${SHIMMER}`} />
          <Skeleton className={`h-9 w-9 rounded-lg ${SHIMMER}`} />
        </div>
      </div>
    </section>
  );
}

function MarketChartSkeleton() {
  return (
    <section className={`${SURFACE} overflow-hidden rounded-3xl`}>
      <div className="border-b border-slate-200 px-5 py-5 dark:border-white/10 sm:px-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-4">
            <Skeleton className={`h-6 w-32 rounded-full ${SHIMMER}`} />
            <div className="flex items-center gap-3">
              <Skeleton className={`h-11 w-11 rounded-2xl ${SHIMMER}`} />
              <div className="space-y-2">
                <Skeleton className={`h-6 w-48 rounded-lg ${SHIMMER}`} />
                <Skeleton
                  className={`h-4 w-52 max-w-full rounded-full ${SHIMMER}`}
                />
              </div>
            </div>
          </div>

          <div className="flex gap-2 overflow-hidden">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton
                key={index}
                className={`h-10 w-16 shrink-0 rounded-xl ${SHIMMER}`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="p-2 sm:p-3">
        <div className="rounded-2xl border border-slate-200 p-3 dark:border-white/10">
          <Skeleton
            className={`h-[380px] w-full rounded-xl sm:h-[480px] ${SHIMMER}`}
          />
        </div>
      </div>
    </section>
  );
}

export default function Loading() {
  return (
    <div className="space-y-5">
      <WelcomeSkeleton />
      <NoticeSkeleton />
      <AccountOverviewSkeleton />
      <PortfolioSkeleton />
      <TransactionHistorySkeleton />
      <MarketChartSkeleton />
    </div>
  );
}
