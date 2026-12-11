import { CheckCircle2, KeyRound, PackageCheck, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { DemoLoginButtons } from '../components/DemoLoginButtons'
import { DeskTrustBadge, StatusBadge, TypePill } from '../components/StatusBadge'
import { APP_CONFIG } from '../config'
import { useAuth } from '../hooks/useAuth'
import {
  useConfirmHandover,
  useDeskItems,
  useMarkReceivedAtDesk,
} from '../hooks/useCampusQueries'

type DeskTab = 'awaiting' | 'held' | 'returned'

export function SecurityDeskPage() {
  const { user } = useAuth()
  const isSecurity = user?.role === 'security'
  const { data: items = [], isLoading } = useDeskItems(isSecurity, user?.id ?? null)
  const markReceived = useMarkReceivedAtDesk()
  const confirmHandover = useConfirmHandover()

  const [tab, setTab] = useState<DeskTab>('awaiting')
  const [codes, setCodes] = useState<Record<string, string>>({})

  if (!user || !isSecurity) {
    return (
      <div className="mx-auto max-w-lg space-y-5 py-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            Security Desk Console
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {user
              ? 'This console is restricted to Campus Security staff.'
              : 'Sign in with a Security Desk account to log received items and verify handover codes.'}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Pickup Point: {APP_CONFIG.securityPickupPoint.label}
          </p>
        </div>
        <DemoLoginButtons />
      </div>
    )
  }

  const awaitingItems = items.filter(
    (i) => !i.held_at_desk && i.status !== 'returned',
  )
  const heldItems = items.filter(
    (i) => i.held_at_desk && i.status !== 'returned',
  )
  const returnedItems = items.filter((i) => i.status === 'returned')

  const handleMarkReceived = async (itemId: string) => {
    try {
      await markReceived.mutateAsync(itemId)
      toast.success('Item logged as received at Security Desk.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.')
    }
  }

  const handleVerifyCode = async (e: FormEvent, itemId: string) => {
    e.preventDefault()
    const code = (codes[itemId] ?? '').trim()
    if (code.length < 6) {
      toast.error('Enter the 6-digit handover code.')
      return
    }
    try {
      await confirmHandover.mutateAsync({ itemId, handoverCode: code })
      toast.success('Handover code verified! Item marked Returned.')
      setCodes((prev) => ({ ...prev, [itemId]: '' }))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid handover code.')
    }
  }

  const visibleItems =
    tab === 'awaiting'
      ? awaitingItems
      : tab === 'held'
        ? heldItems
        : returnedItems

  const tabClass = (t: DeskTab) =>
    `inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
      tab === t
        ? 'bg-emerald-700 text-white'
        : 'border border-slate-200 bg-slate-50/90 text-slate-600 hover:bg-white hover:text-slate-900'
    }`

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-slate-50/90 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-700 text-white">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-slate-900">
              {APP_CONFIG.securityPickupPoint.name} Console
            </h1>
            <p className="text-xs text-slate-600 sm:text-sm">
              {APP_CONFIG.securityPickupPoint.label}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-center">
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-1.5">
            <p className="text-base font-semibold text-slate-900">
              {awaitingItems.length}
            </p>
            <p className="text-[11px] text-slate-500">Awaiting</p>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-white px-3 py-1.5">
            <p className="text-base font-semibold text-emerald-700">
              {heldItems.length}
            </p>
            <p className="text-[11px] text-slate-500">Held</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-1.5">
            <p className="text-base font-semibold text-slate-700">
              {returnedItems.length}
            </p>
            <p className="text-[11px] text-slate-500">Returned</p>
          </div>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'awaiting'}
          onClick={() => setTab('awaiting')}
          className={tabClass('awaiting')}
        >
          Awaiting Drop-off ({awaitingItems.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'held'}
          onClick={() => setTab('held')}
          className={tabClass('held')}
        >
          Held at Desk ({heldItems.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'returned'}
          onClick={() => setTab('returned')}
          className={tabClass('returned')}
        >
          Returned via Desk ({returnedItems.length})
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-2xl bg-slate-200/70"
            />
          ))}
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
          No items in this Security Desk queue.
        </div>
      ) : (
        <div className="space-y-3">
          {visibleItems.map((item) => {
            const awaitingHandoverCode =
              (item.type === 'found' && item.status === 'claimed') ||
              (item.type === 'lost' && item.status === 'found')

            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-slate-50/90 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <TypePill type={item.type} />
                    <StatusBadge status={item.status} />
                    {item.held_at_desk && <DeskTrustBadge />}
                  </div>
                  <Link
                    to={`/items/${item.id}`}
                    className="block text-base font-bold text-slate-900 hover:text-blue-700"
                  >
                    {item.title}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {item.category} • {item.location} • Posted by{' '}
                    {item.owner?.full_name ?? 'Campus Member'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!item.held_at_desk && item.status !== 'returned' && (
                    <button
                      type="button"
                      disabled={markReceived.isPending}
                      onClick={() => void handleMarkReceived(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60"
                    >
                      <PackageCheck className="h-4 w-4" aria-hidden="true" />
                      Mark Received
                    </button>
                  )}

                  {item.held_at_desk && awaitingHandoverCode && (
                    <form
                      onSubmit={(e) => void handleVerifyCode(e, item.id)}
                      className="flex items-center gap-2"
                    >
                      <div className="relative">
                        <KeyRound
                          className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-slate-400"
                          aria-hidden="true"
                        />
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          aria-label={`Handover code for ${item.title}`}
                          value={codes[item.id] ?? ''}
                          onChange={(e) =>
                            setCodes((prev) => ({
                              ...prev,
                              [item.id]: e.target.value.replace(/\D/g, ''),
                            }))
                          }
                          placeholder="6-digit code"
                          className="w-36 rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-8 font-mono text-xs tracking-wider text-slate-900 focus:border-emerald-600 focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={confirmHandover.isPending}
                        className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Verify &amp; Return
                      </button>
                    </form>
                  )}

                  <Link
                    to={`/items/${item.id}`}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Details
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
