import { ShieldCheck } from 'lucide-react'
import { STATUS_META } from '../config'
import type { ItemStatus, ItemType } from '../types'

export function StatusBadge({ status }: { status: ItemStatus }) {
  const meta = STATUS_META[status]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} aria-hidden="true" />
      {meta.label}
    </span>
  )
}

export function TypePill({ type }: { type: ItemType }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
        type === 'lost'
          ? 'bg-amber-100/80 text-amber-900'
          : 'bg-blue-100/80 text-blue-900'
      }`}
    >
      {type}
    </span>
  )
}

export function DeskTrustBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200/80 bg-emerald-50/80 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
      <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-700" aria-hidden="true" />
      Held at Security Desk
    </span>
  )
}
