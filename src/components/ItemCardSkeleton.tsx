export function ItemCardSkeleton() {
  return (
    <div
      className="flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-slate-50/80"
      aria-hidden="true"
    >
      <div className="h-36 w-full animate-pulse bg-slate-200/80" />
      <div className="flex flex-col gap-2.5 p-3.5">
        <div className="h-3 w-16 animate-pulse rounded-full bg-slate-200" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
        <div className="space-y-1">
          <div className="h-3 w-full animate-pulse rounded bg-slate-200/70" />
          <div className="h-3 w-5/6 animate-pulse rounded bg-slate-200/70" />
        </div>
        <div className="mt-1 flex gap-3 border-t border-slate-200/70 pt-2.5">
          <div className="h-3 w-16 animate-pulse rounded bg-slate-200/70" />
          <div className="h-3 w-20 animate-pulse rounded bg-slate-200/70" />
        </div>
      </div>
    </div>
  )
}
