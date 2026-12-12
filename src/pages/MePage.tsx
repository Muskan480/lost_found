import { useQueryClient } from '@tanstack/react-query'
import {
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  Inbox,
  KeyRound,
  LogOut,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { ClaimProgressStepper } from '../components/ClaimProgressStepper'
import { DeleteReportDialog } from '../components/DeleteReportDialog'
import { DemoLoginButtons } from '../components/DemoLoginButtons'
import { EditItemModal } from '../components/EditItemModal'
import { ReviewClaimCard } from '../components/ReviewClaimCard'
import { StatusBadge, TypePill } from '../components/StatusBadge'
import { useAuth } from '../hooks/useAuth'
import {
  useClaimsToReview,
  useCloseItem,
  useItems,
  useMyClaims,
  useReopenItem,
  useWithdrawClaim,
} from '../hooks/useCampusQueries'
import { api, isDemoMode } from '../lib/api'
import type { Item } from '../types'

type DashboardTab = 'review' | 'posts' | 'claims' | 'found'

export function MePage() {
  const { user, signOut } = useAuth()
  const queryClient = useQueryClient()

  const { data: items = [] } = useItems()
  const { data: myClaims = [] } = useMyClaims(user?.id ?? null)
  const { data: claimsToReview = [] } = useClaimsToReview(user?.id ?? null)

  const closeItem = useCloseItem()
  const reopenItem = useReopenItem()
  const withdrawClaim = useWithdrawClaim()

  const [selectedTab, setSelectedTab] = useState<DashboardTab | null>(null)
  const activeTab: DashboardTab =
    selectedTab ?? (claimsToReview.length > 0 ? 'review' : 'posts')
  const setActiveTab = setSelectedTab
  const [editingItem, setEditingItem] = useState<Item | null>(null)
  const [deletingItem, setDeletingItem] = useState<Item | null>(null)

  if (!user) {
    return (
      <div className="mx-auto max-w-lg space-y-5 py-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs">
          <User className="mx-auto mb-3 h-8 w-8 text-blue-600" aria-hidden="true" />
          <h1 className="text-xl font-bold text-slate-900">Your Campus Profile</h1>
          <p className="mt-1 text-sm text-slate-600">
            Sign in to view your posts, claims to review, and handover codes.
          </p>
          <Link
            to="/auth?redirect=/me"
            className="mt-4 inline-flex rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Sign in or Sign up
          </Link>
        </div>
        <DemoLoginButtons />
      </div>
    )
  }

  const myPosts = items.filter((i) => i.owner_id === user.id)
  const myFoundPosts = myPosts.filter((i) => i.type === 'found')
  const myLostResponses = myClaims.filter(({ item }) => item.type === 'lost')

  const handleResetDemo = async () => {
    if (!api.resetDemoData) return
    await api.resetDemoData()
    await queryClient.invalidateQueries()
    toast.success('Demo data reset to initial state.')
  }

  const handleClose = async (id: string) => {
    try {
      await closeItem.mutateAsync(id)
      toast.success('Item marked as Returned.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.')
    }
  }

  const handleReopen = async (id: string) => {
    try {
      await reopenItem.mutateAsync(id)
      toast.success('Item reopened.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.')
    }
  }

  const handleWithdraw = async (claimId: string) => {
    try {
      await withdrawClaim.mutateAsync(claimId)
      toast.success('Claim withdrawn.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not withdraw.')
    }
  }

  const tabClass = (tab: DashboardTab) =>
    `inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
      activeTab === tab
        ? 'bg-slate-900 text-white'
        : 'border border-slate-200 bg-slate-50/90 text-slate-600 hover:bg-white hover:text-slate-900'
    }`

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {/* Profile header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-slate-50/90 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100/80 text-base font-semibold text-blue-800">
            {user.full_name.charAt(0)}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-semibold text-slate-900 sm:text-lg">
                {user.full_name}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50/90 px-2 py-0.5 text-[11px] font-medium text-emerald-800 border border-emerald-200/70">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                {user.role === 'security' ? 'Security Desk' : 'Verified Student'}
              </span>
            </div>
            <p className="text-xs text-slate-500 sm:text-sm">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {user.role === 'security' && (
            <Link
              to="/security"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Open Security Desk
            </Link>
          )}
          {isDemoMode && (
            <button
              type="button"
              onClick={() => void handleResetDemo()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset demo data
            </button>
          )}
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </div>

      <DemoLoginButtons />

      {/* Dashboard Tabs */}
      <div
        className="flex gap-2 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Dashboard sections"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'review'}
          onClick={() => setActiveTab('review')}
          className={tabClass('review')}
        >
          <Inbox className="h-4 w-4" aria-hidden="true" />
          Claims to review
          <span
            className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
              activeTab === 'review'
                ? 'bg-white/20 text-white'
                : claimsToReview.length > 0
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-100 text-slate-600'
            }`}
          >
            {claimsToReview.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'posts'}
          onClick={() => setActiveTab('posts')}
          className={tabClass('posts')}
        >
          <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
          My Posts ({myPosts.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'claims'}
          onClick={() => setActiveTab('claims')}
          className={tabClass('claims')}
        >
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          My Claims ({myClaims.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'found'}
          onClick={() => setActiveTab('found')}
          className={tabClass('found')}
        >
          <PackageCheck className="h-4 w-4" aria-hidden="true" />
          Items I Found ({myFoundPosts.length + myLostResponses.length})
        </button>
      </div>

      {/* TAB 1: CLAIMS TO REVIEW */}
      {activeTab === 'review' && (
        <section className="space-y-3" aria-label="Claims to review">
          {claimsToReview.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
              No pending claims waiting for your review.
            </div>
          ) : (
            claimsToReview.map(({ claim, item, secret }) => (
              <ReviewClaimCard
                key={claim.id}
                claim={claim}
                item={item}
                secret={secret}
                showItemLink
              />
            ))
          )}
        </section>
      )}

      {/* TAB 2: MY POSTS */}
      {activeTab === 'posts' && (
        <section className="space-y-2.5" aria-label="My Posts">
          {myPosts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/80 p-6 text-center text-sm text-slate-600">
              You haven&apos;t posted any lost or found items yet.{' '}
              <Link to="/report" className="font-semibold text-blue-700 hover:underline">
                Report an item
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {myPosts.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-slate-50/90 p-3.5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <TypePill type={item.type} />
                      <StatusBadge status={item.status} />
                      <span className="text-xs text-slate-500">
                        {item.location}
                      </span>
                    </div>
                    <Link
                      to={`/items/${item.id}`}
                      className="block truncate text-sm font-semibold text-slate-900 hover:text-blue-700 sm:text-base"
                    >
                      {item.title}
                    </Link>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      to={`/items/${item.id}`}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Open
                    </Link>
                    <button
                      type="button"
                      onClick={() => setEditingItem(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingItem(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-300/80 bg-rose-50/70 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100/80"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete Report
                    </button>
                    {item.status !== 'returned' ? (
                      <button
                        type="button"
                        disabled={closeItem.isPending}
                        onClick={() => void handleClose(item.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-300/80 bg-emerald-50/70 px-2.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100/80"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Close
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={reopenItem.isPending}
                        onClick={() => void handleReopen(item.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Reopen
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: MY CLAIMS */}
      {activeTab === 'claims' && (
        <section className="space-y-2.5" aria-label="My Claims">
          {myClaims.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/80 p-6 text-center text-sm text-slate-600">
              You haven&apos;t submitted any verification claims yet.
            </div>
          ) : (
            myClaims.map(({ claim, item }) => (
              <div
                key={claim.id}
                className="space-y-2.5 rounded-xl border border-slate-200/90 bg-slate-50/90 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <TypePill type={item.type} />
                      <StatusBadge status={item.status} />
                    </div>
                    <Link
                      to={`/items/${item.id}`}
                      className="mt-1 block text-sm font-semibold text-slate-900 hover:text-blue-700 sm:text-base"
                    >
                      {item.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Your answer: &ldquo;{claim.answer}&rdquo;
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {claim.status === 'approved' &&
                      item.status !== 'returned' &&
                      claim.handover_code && (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50/80 px-2.5 py-1 font-mono text-xs font-semibold text-blue-900">
                          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                          Code: {claim.handover_code}
                        </span>
                      )}
                    {claim.status === 'pending' && (
                      <button
                        type="button"
                        disabled={withdrawClaim.isPending}
                        onClick={() => void handleWithdraw(claim.id)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Withdraw
                      </button>
                    )}
                    <Link
                      to={`/items/${item.id}`}
                      className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-900"
                    >
                      {claim.status === 'approved' && item.status !== 'returned'
                        ? 'View Handover'
                        : 'View Item'}
                    </Link>
                  </div>
                </div>

                <ClaimProgressStepper
                  claimStatus={claim.status}
                  itemStatus={item.status}
                  rejectReason={claim.reject_reason}
                />
              </div>
            ))
          )}
        </section>
      )}

      {/* TAB 4: ITEMS I FOUND */}
      {activeTab === 'found' && (
        <section className="space-y-3" aria-label="Items I Found">
          {myFoundPosts.length === 0 && myLostResponses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
              No found-item posts or responses to lost reports yet.
            </div>
          ) : (
            <div className="space-y-3">
              {myFoundPosts.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                        Found post by you
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <Link
                      to={`/items/${item.id}`}
                      className="mt-1 block text-base font-semibold text-slate-900 hover:text-blue-700"
                    >
                      {item.title}
                    </Link>
                  </div>
                  <Link
                    to={`/items/${item.id}`}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Manage
                  </Link>
                </div>
              ))}

              {myLostResponses.map(({ claim, item }) => (
                <div
                  key={claim.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        You reported finding this lost item
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <Link
                      to={`/items/${item.id}`}
                      className="mt-1 block text-base font-semibold text-slate-900 hover:text-blue-700"
                    >
                      {item.title}
                    </Link>
                  </div>
                  <Link
                    to={`/items/${item.id}`}
                    className="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    {claim.status === 'approved' && item.status !== 'returned'
                      ? 'Complete Handover'
                      : 'Open'}
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {editingItem && (
        <EditItemModal
          item={editingItem}
          open={Boolean(editingItem)}
          onClose={() => setEditingItem(null)}
        />
      )}

      {deletingItem && (
        <DeleteReportDialog
          item={deletingItem}
          activeClaimsCount={
            claimsToReview.filter((entry) => entry.item.id === deletingItem.id)
              .length
          }
          open={Boolean(deletingItem)}
          onClose={() => setDeletingItem(null)}
        />
      )}
    </div>
  )
}
