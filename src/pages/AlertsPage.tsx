import { useQueryClient } from '@tanstack/react-query'
import { formatDistanceToNow, parseISO } from 'date-fns'
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  Inbox,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { DemoLoginButtons } from '../components/DemoLoginButtons'
import { useAuth } from '../hooks/useAuth'
import { useNotifications } from '../hooks/useCampusQueries'
import { api } from '../lib/api'
import type { NotificationType } from '../types'

const NOTIF_BADGES: Record<
  NotificationType,
  { label: string; badgeClass: string; Icon: typeof Bell }
> = {
  new_claim: {
    label: 'New claim',
    badgeClass: 'bg-blue-100 text-blue-800',
    Icon: Inbox,
  },
  claim_approved: {
    label: 'Approved',
    badgeClass: 'bg-emerald-100 text-emerald-800',
    Icon: CheckCircle2,
  },
  claim_rejected: {
    label: 'Declined',
    badgeClass: 'bg-rose-100 text-rose-800',
    Icon: XCircle,
  },
  item_returned: {
    label: 'Returned',
    badgeClass: 'bg-teal-100 text-teal-800',
    Icon: Sparkles,
  },
  possible_match: {
    label: 'Possible match',
    badgeClass: 'bg-violet-100 text-violet-800',
    Icon: Bell,
  },
}

export function AlertsPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { data: notifications = [], isLoading } = useNotifications(user?.id ?? null)

  if (!user) {
    return (
      <div className="mx-auto max-w-lg space-y-5 py-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs">
          <Bell className="mx-auto mb-3 h-8 w-8 text-blue-600" aria-hidden="true" />
          <h1 className="text-xl font-bold text-slate-900">Alerts &amp; Updates</h1>
          <p className="mt-1 text-sm text-slate-600">
            Sign in to view claim notifications, approvals, and item matches.
          </p>
          <Link
            to="/auth?redirect=/alerts"
            className="mt-4 inline-flex rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Sign in
          </Link>
        </div>
        <DemoLoginButtons />
      </div>
    )
  }

  const handleMarkAll = async () => {
    try {
      await api.markAllNotificationsRead()
      await queryClient.invalidateQueries({ queryKey: ['notifications'] })
      toast.success('All notifications marked read.')
    } catch {
      toast.error('Could not update notifications.')
    }
  }

  const handleMarkOne = async (id: string) => {
    await api.markNotificationRead(id)
    await queryClient.invalidateQueries({ queryKey: ['notifications'] })
  }

  return (
    <div className="mx-auto max-w-2xl space-y-3.5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">Alerts</h1>
          <p className="text-xs text-slate-500 sm:text-sm">
            Live updates for {user.full_name}
          </p>
        </div>
        {notifications.some((n) => !n.read) && (
          <button
            type="button"
            onClick={() => void handleMarkAll()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Mark all read
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-18 animate-pulse rounded-xl bg-slate-200/70"
            />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/80 p-6 text-center text-sm text-slate-600">
          You have no notifications yet.
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => {
            const meta = NOTIF_BADGES[n.type]
            const Icon = meta.Icon
            return (
              <Link
                key={n.id}
                to={`/items/${n.item_id}`}
                onClick={() => void handleMarkOne(n.id)}
                className={`block rounded-xl border p-3.5 transition ${
                  n.read
                    ? 'border-slate-200/90 bg-slate-50/80 text-slate-700 hover:border-slate-300 hover:bg-white'
                    : 'border-blue-300/80 bg-white text-slate-900 hover:border-blue-400'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                    >
                      <Icon className="h-3 w-3" aria-hidden="true" />
                      {meta.label}
                    </span>
                    {!n.read && (
                      <span
                        className="h-2 w-2 rounded-full bg-blue-600"
                        aria-label="Unread"
                      />
                    )}
                  </div>
                  <span className="shrink-0 text-[11px] text-slate-500">
                    {formatDistanceToNow(parseISO(n.created_at), {
                      addSuffix: true,
                    })}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-semibold">{n.title}</p>
                <p className="mt-0.5 text-sm text-slate-600">{n.body}</p>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
