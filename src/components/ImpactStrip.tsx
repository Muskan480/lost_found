import { Activity, Clock, MapPin, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCampusStats } from '../hooks/useCampusQueries'

function formatDurationHours(hours: number): string {
  if (hours < 24) return `${hours}h`
  const days = Math.floor(hours / 24)
  const rem = hours % 24
  return rem === 0 ? `${days}d` : `${days}d ${rem}h`
}

export function ImpactStrip() {
  const { data: stats, isLoading } = useCampusStats()

  if (isLoading) {
    return (
      <section aria-label="Campus impact stats" className="grid gap-3 lg:grid-cols-12">
        <div className="grid gap-3 sm:grid-cols-3 lg:col-span-7">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-xl bg-slate-200/70"
            />
          ))}
        </div>
        <div className="h-20 animate-pulse rounded-xl bg-slate-200/70 lg:col-span-5" />
      </section>
    )
  }

  if (!stats) return null

  const maxHotspotCount = Math.max(
    1,
    ...stats.topHotspots.map((h) => h.count),
  )

  return (
    <section
      aria-labelledby="impact-heading"
      className="rounded-xl border border-slate-200/90 bg-slate-50/90 p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="impact-heading" className="text-sm font-semibold text-slate-900">
          Campus Impact &amp; Hotspots
        </h2>
        <span className="text-[11px] font-medium text-slate-500">
          Live from campus reports
        </span>
      </div>

      <div className="grid gap-3.5 lg:grid-cols-12">
        <div className="grid gap-2.5 sm:grid-cols-3 lg:col-span-7">
          <div className="rounded-lg border border-slate-200/80 bg-white/80 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              Items Reunited
            </div>
            <p className="mt-1 text-xl font-semibold text-slate-900">
              {stats.itemsReunited}
            </p>
            <p className="text-[11px] text-slate-500">
              Returned safely
            </p>
          </div>

          <div className="rounded-lg border border-slate-200/80 bg-white/80 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
              <Activity className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
              Active Reports
            </div>
            <p className="mt-1 text-xl font-semibold text-slate-900">
              {stats.activeReports}
            </p>
            <p className="text-[11px] text-slate-500">
              Open lost &amp; found
            </p>
          </div>

          <div className="rounded-lg border border-slate-200/80 bg-white/80 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
              <Clock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              Avg. Return Time
            </div>
            <p className="mt-1 text-xl font-semibold text-slate-900">
              {formatDurationHours(stats.avgReturnHours)}
            </p>
            <p className="text-[11px] text-slate-500">
              Report to approval
            </p>
          </div>
        </div>

        {/* Top 3 Lost-Item Hotspots */}
        <div className="rounded-lg border border-slate-200/80 bg-white/80 p-3 lg:col-span-5">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <MapPin className="h-3 w-3 text-amber-600" aria-hidden="true" />
            Top 3 Lost-Item Hotspots
          </div>

          {stats.topHotspots.length === 0 ? (
            <p className="text-xs text-slate-500">No lost-item hotspots yet.</p>
          ) : (
            <div className="space-y-2">
              {stats.topHotspots.map((spot) => {
                const widthPct = Math.round(
                  (spot.count / maxHotspotCount) * 100,
                )
                return (
                  <Link
                    key={spot.location}
                    to={`/browse?type=lost&location=${encodeURIComponent(spot.location)}`}
                    className="group block"
                  >
                    <div className="mb-0.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800 group-hover:text-blue-700">
                        {spot.location}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {spot.count} {spot.count === 1 ? 'report' : 'reports'}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-amber-500/85 transition-all duration-500"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
