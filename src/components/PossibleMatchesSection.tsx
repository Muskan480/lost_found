import { ArrowRight, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useItemMatches } from '../hooks/useCampusQueries'
import { StatusBadge, TypePill } from './StatusBadge'

export function PossibleMatchesSection({ itemId }: { itemId: string }) {
  const { data: matches = [] } = useItemMatches(itemId)

  if (matches.length === 0) return null

  return (
    <section
      aria-label="Possible matches"
      className="space-y-3 rounded-xl border border-slate-200/90 bg-slate-50/90 p-4"
    >
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100/80 text-indigo-700">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
            Possible Matches ({matches.length})
          </h2>
          <p className="text-xs text-slate-500">
            Opposite-type campus reports that closely align
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {matches.map(({ match, otherItem }) => (
          <Link
            key={match.id}
            to={`/items/${otherItem.id}`}
            className="group flex flex-col justify-between rounded-lg border border-slate-200 bg-white/90 p-3.5 transition hover:border-blue-300 hover:bg-white"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <TypePill type={otherItem.type} />
                  <StatusBadge status={otherItem.status} />
                </div>
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
                  {match.score}% match
                </span>
              </div>

              <h3 className="mt-2 text-sm font-semibold text-slate-900 group-hover:text-blue-700">
                {otherItem.title}
              </h3>

              <div className="mt-1.5 flex flex-wrap gap-1">
                {match.reasons.map((reason) => (
                  <span
                    key={reason}
                    className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600"
                  >
                    {reason}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-xs font-medium text-blue-700">
              <span>{otherItem.location}</span>
              <span className="inline-flex items-center gap-1">
                Inspect match
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
