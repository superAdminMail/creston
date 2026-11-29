import { Skeleton } from "@/components/ui/skeleton";

const skeletonClass = "animate-pulse bg-slate-100 dark:bg-slate-800/60";

export default function InsuranceLoading() {
  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="w-full max-w-2xl space-y-4">
            <Skeleton className={`size-11 rounded-xl ${skeletonClass}`} />
            <Skeleton className={`h-3 w-32 ${skeletonClass}`} />
            <Skeleton className={`h-8 w-3/4 max-w-md ${skeletonClass}`} />
            <Skeleton className={`h-4 w-full max-w-xl ${skeletonClass}`} />
            <Skeleton className={`h-4 w-4/5 max-w-lg ${skeletonClass}`} />
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <Skeleton className={`size-12 rounded-xl ${skeletonClass}`} />
            <div className="space-y-2">
              <Skeleton className={`h-3 w-24 ${skeletonClass}`} />
              <Skeleton className={`h-7 w-12 ${skeletonClass}`} />
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <Skeleton className={`h-4 w-28 ${skeletonClass}`} />
              <Skeleton className={`size-10 rounded-xl ${skeletonClass}`} />
            </div>
            <Skeleton className={`mt-5 h-8 w-16 ${skeletonClass}`} />
            <Skeleton className={`mt-3 h-3 w-36 ${skeletonClass}`} />
          </div>
        ))}
      </div>

      <section className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <Skeleton className={`h-6 w-48 ${skeletonClass}`} />
            <Skeleton className={`h-4 w-72 max-w-full ${skeletonClass}`} />
          </div>

          <Skeleton
            className={`h-10 w-full rounded-lg sm:max-w-xs ${skeletonClass}`}
          />
        </div>

        <div className="flex gap-2 overflow-hidden pb-1">
          {[20, 24, 16, 16, 20, 16].map((width, index) => (
            <Skeleton
              key={index}
              className={`h-9 shrink-0 rounded-full ${skeletonClass}`}
              style={{ width: `${width * 4}px` }}
            />
          ))}
        </div>

        <div className="grid gap-4 xl:grid-cols-2">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Skeleton className={`size-11 rounded-xl ${skeletonClass}`} />
                  <div className="space-y-2">
                    <Skeleton className={`h-4 w-36 ${skeletonClass}`} />
                    <Skeleton className={`h-3 w-24 ${skeletonClass}`} />
                  </div>
                </div>
                <Skeleton
                  className={`h-6 w-20 rounded-full ${skeletonClass}`}
                />
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Skeleton className={`h-3 w-24 ${skeletonClass}`} />
                  <Skeleton className={`h-6 w-28 ${skeletonClass}`} />
                </div>
                <div className="space-y-2">
                  <Skeleton className={`h-3 w-20 ${skeletonClass}`} />
                  <Skeleton className={`h-6 w-28 ${skeletonClass}`} />
                </div>
              </div>

              <div className="mt-5 space-y-3 rounded-lg bg-slate-50 p-4">
                <div className="flex justify-between gap-3">
                  <Skeleton className={`h-3 w-24 ${skeletonClass}`} />
                  <Skeleton className={`h-3 w-28 ${skeletonClass}`} />
                </div>
                <div className="flex justify-between gap-3">
                  <Skeleton className={`h-3 w-24 ${skeletonClass}`} />
                  <Skeleton className={`h-3 w-28 ${skeletonClass}`} />
                </div>
              </div>

              <div className="mt-5 flex justify-between gap-3">
                <Skeleton className={`h-9 w-28 rounded-lg ${skeletonClass}`} />
                <Skeleton className={`h-9 w-32 rounded-lg ${skeletonClass}`} />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
