import { formatDistanceToNow, parseISO } from 'date-fns'
import { Calendar, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Item } from '../types'
import { ItemPhoto } from './ItemPhoto'
import { DeskTrustBadge, StatusBadge } from './StatusBadge'

export function ItemCard({ item }: { item: Item }) {
  const relativeTime = formatDistanceToNow(parseISO(item.occurred_at), {
    addSuffix: true,
  })

  return (
    <Link
      to={`/items/${item.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-slate-50/80 transition hover:border-slate-300 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
    >
      <div className="relative overflow-hidden bg-slate-200/60">
        <ItemPhoto
          item={item}
          className="h-36 w-full transition duration-300 group-hover:scale-[1.02]"
        />
        <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
          <StatusBadge status={item.status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="text-[11px] font-medium text-slate-500">
            {item.category}
          </span>
          {item.held_at_desk && <DeskTrustBadge />}
        </div>

        <h3 className="line-clamp-2 text-[15px] leading-snug font-semibold text-slate-900 group-hover:text-blue-700">
          {item.title}
        </h3>

        <p className="line-clamp-2 text-[13px] leading-relaxed text-slate-600">
          {item.description}
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-200/70 pt-2.5 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3 text-slate-400" aria-hidden="true" />
            {item.location}
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3 w-3 text-slate-400" aria-hidden="true" />
            {relativeTime}
          </span>
        </div>
      </div>
    </Link>
  )
}
