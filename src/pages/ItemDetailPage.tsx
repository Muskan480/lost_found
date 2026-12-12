import { format, parseISO } from 'date-fns'
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Edit3,
  HelpCircle,
  Lock,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ClaimProgressStepper } from '../components/ClaimProgressStepper'
import { ClaimSheetModal } from '../components/ClaimSheetModal'
import { DeleteReportDialog } from '../components/DeleteReportDialog'
import { EditItemModal } from '../components/EditItemModal'
import { HandoverPanel } from '../components/HandoverPanel'
import { ItemPhoto } from '../components/ItemPhoto'
import { PossibleMatchesSection } from '../components/PossibleMatchesSection'
import { ReviewClaimCard } from '../components/ReviewClaimCard'
import { DeskTrustBadge, StatusBadge, TypePill } from '../components/StatusBadge'
import { APP_CONFIG } from '../config'
import { useAuth } from '../hooks/useAuth'
import {
  useCloseItem,
  useItem,
  useItemClaims,
  useReopenItem,
  useWithdrawClaim,
} from '../hooks/useCampusQueries'

export function ItemDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data, isLoading } = useItem(id)
  const { data: claims = [] } = useItemClaims(id, user?.id ?? null)
  const withdrawClaim = useWithdrawClaim()
  const closeItem = useCloseItem()
  const reopenItem = useReopenItem()

  const [activePhotoIndex, setActivePhotoIndex] = useState(0)
  const [claimModalOpen, setClaimModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [returnedItemTitle, setReturnedItemTitle] = useState<string | null>(
    null,
  )

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="h-6 w-28 animate-pulse rounded bg-slate-200" />
        <div className="grid gap-6 md:grid-cols-2">
          <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <div className="h-6 w-1/3 animate-pulse rounded bg-slate-200" />
            <div className="h-8 w-3/4 animate-pulse rounded bg-slate-200" />
            <div className="h-20 w-full animate-pulse rounded bg-slate-100" />
          </div>
        </div>
      </div>
    )
  }

  if (!data) {
    if (returnedItemTitle) {
      return (
        <div className="mx-auto max-w-lg space-y-4 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-teal-50 p-8 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm">
            <Sparkles className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-emerald-950">
            Handover Complete &mdash; Safely Returned &amp; Archived!
          </h1>
          <p className="text-sm text-emerald-900">
            &ldquo;{returnedItemTitle}&rdquo; has been reunited with its owner
            and automatically removed from active storage. Impact stats remain
            updated.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/browse"
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Browse Reports
            </Link>
            <Link
              to="/"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Back to Home
            </Link>
          </div>
        </div>
      )
    }

    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <h1 className="text-lg font-bold text-slate-900">Item not found</h1>
        <p className="mt-1 text-sm text-slate-600">
          This report may have been removed or the link is invalid.
        </p>
        <Link
          to="/browse"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Browse
        </Link>
      </div>
    )
  }

  const { item, secret } = data
  const isOwner = user?.id === item.owner_id
  const approvedClaim = claims.find((c) => c.status === 'approved') ?? null
  const pendingClaims = claims.filter((c) => c.status === 'pending')

  const myClaims = user ? claims.filter((c) => c.claimant_id === user.id) : []
  const myPendingClaim = myClaims.find((c) => c.status === 'pending') ?? null
  const myLatestClaim = myClaims[0] ?? null
  const attemptsUsed = myClaims.length
  const attemptsLeft = Math.max(0, APP_CONFIG.maxClaimAttempts - attemptsUsed)

  const isItemOpenForClaims =
    (item.status === 'lost' || item.status === 'found') && !approvedClaim
  const canStartClaim =
    !isOwner &&
    isItemOpenForClaims &&
    !myPendingClaim &&
    attemptsUsed < APP_CONFIG.maxClaimAttempts

  const actionLabel =
    myClaims.some((c) => c.status === 'rejected')
      ? `Retry Verification (${attemptsLeft} left)`
      : item.type === 'found'
        ? 'This is mine'
        : 'I found this'

  const handleClaimAction = () => {
    if (!user) {
      navigate(`/auth?redirect=${encodeURIComponent(`/items/${item.id}`)}`)
      return
    }
    setClaimModalOpen(true)
  }

  const handleWithdraw = async (claimId: string) => {
    try {
      await withdrawClaim.mutateAsync(claimId)
      toast.success('Claim withdrawn.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not withdraw claim.')
    }
  }

  const handleClose = async () => {
    try {
      await closeItem.mutateAsync(item.id)
      toast.success('Item marked as Returned.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not close item.')
    }
  }

  const handleReopen = async () => {
    try {
      await reopenItem.mutateAsync(item.id)
      toast.success('Item reopened.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not reopen item.')
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/browse"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to reports
        </Link>

        {isOwner && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setEditModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => setDeleteDialogOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-300/80 bg-rose-50/70 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100/80"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete Report
            </button>
            {item.status !== 'returned' ? (
              <button
                type="button"
                disabled={closeItem.isPending}
                onClick={() => void handleClose()}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-300/80 bg-emerald-50/70 px-2.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100/80"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Mark Returned
              </button>
            ) : (
              <button
                type="button"
                disabled={reopenItem.isPending}
                onClick={() => void handleReopen()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reopen
              </button>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-12 md:gap-5">
        {/* Photo Column */}
        <div className="space-y-2.5 md:col-span-6">
          <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-slate-50">
            <ItemPhoto
              item={item}
              photoIndex={activePhotoIndex}
              className="h-60 w-full sm:h-72"
            />
          </div>

          {item.photos.length > 1 && !item.is_photo_redacted && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {item.photos.map((photo, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePhotoIndex(idx)}
                  aria-label={`View photo ${idx + 1}`}
                  className={`h-14 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                    idx === activePhotoIndex
                      ? 'border-blue-700 ring-1 ring-blue-700/20'
                      : 'border-slate-200 opacity-80 hover:opacity-100'
                  }`}
                >
                  <img
                    src={photo}
                    alt={`${item.title} thumbnail ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info Column */}
        <div className="space-y-3.5 md:col-span-6">
          <div className="rounded-xl border border-slate-200/90 bg-slate-50/90 p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-1.5">
              <TypePill type={item.type} />
              <StatusBadge status={item.status} />
              <span className="rounded-md bg-slate-200/70 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                {item.category}
              </span>
              {item.held_at_desk && <DeskTrustBadge />}
            </div>

            <h1 className="mt-2.5 text-lg font-semibold text-slate-900 sm:text-xl">
              {item.title}
            </h1>

            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {item.description}
            </p>

            <dl className="mt-3.5 space-y-2 border-t border-slate-200/70 pt-3 text-xs sm:text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
                <div>
                  <dt className="sr-only">Location</dt>
                  <dd className="font-medium text-slate-800">
                    {item.location}
                    {item.location_detail && (
                      <span className="font-normal text-slate-500">
                        {' '}
                        — {item.location_detail}
                      </span>
                    )}
                  </dd>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Calendar
                  className="h-4 w-4 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
                <div>
                  <dt className="sr-only">Occurred Date</dt>
                  <dd className="text-slate-700">
                    {item.type === 'lost' ? 'Lost on ' : 'Found on '}
                    {format(parseISO(item.occurred_at), 'PPP')}
                  </dd>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-blue-600"
                  aria-hidden="true"
                />
                <div>
                  <dt className="sr-only">Handover method</dt>
                  <dd className="text-slate-700">
                    {item.handover_method === 'security_desk'
                      ? `Handover via ${APP_CONFIG.securityPickupPoint.label}`
                      : 'Direct campus handover after approval'}
                  </dd>
                </div>
              </div>

              {item.owner && (
                <div className="flex items-center gap-2.5">
                  <UserCheck
                    className="h-4 w-4 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <dd className="text-slate-700">
                    Posted by{' '}
                    <span className="font-semibold text-slate-900">
                      {item.owner.full_name}
                    </span>{' '}
                    <span className="ml-1 inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                      Verified campus email
                    </span>
                  </dd>
                </div>
              )}
            </dl>

            {/* Verification Question Preview */}
            <div className="mt-4 rounded-lg border border-slate-200 bg-white/80 p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-800">
                <HelpCircle className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                Verification Question
              </div>
              <p className="mt-1 text-sm text-slate-800">
                {item.verification_question}
              </p>
            </div>

            {/* Claimant status / CTA */}
            {canStartClaim && (
              <div className="mt-4 space-y-1.5">
                {myLatestClaim?.status === 'rejected' && (
                  <div className="mb-2">
                    <ClaimProgressStepper
                      claimStatus="rejected"
                      itemStatus={item.status}
                      rejectReason={myLatestClaim.reject_reason}
                    />
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleClaimAction}
                  className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  {actionLabel}
                </button>
                <p className="text-center text-xs text-slate-500">
                  Your contact details stay hidden until the poster approves.
                </p>
              </div>
            )}

            {!isOwner && myPendingClaim && (
              <div className="mt-5 space-y-3 rounded-xl border border-blue-200 bg-blue-50/40 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-800">
                  Your Claim Status
                </p>
                <ClaimProgressStepper
                  claimStatus={myPendingClaim.status}
                  itemStatus={item.status}
                />
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-slate-600">
                    Waiting for {item.owner?.full_name ?? 'poster'} to review
                  </span>
                  <button
                    type="button"
                    disabled={withdrawClaim.isPending}
                    onClick={() => void handleWithdraw(myPendingClaim.id)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Withdraw
                  </button>
                </div>
              </div>
            )}

            {!isOwner &&
              !myPendingClaim &&
              !approvedClaim &&
              attemptsUsed >= APP_CONFIG.maxClaimAttempts && (
                <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
                  Maximum {APP_CONFIG.maxClaimAttempts} verification attempts
                  reached for this item.
                </p>
              )}
          </div>

          {/* Owner-only secret box */}
          {isOwner && secret && (
            <div className="rounded-xl border border-amber-300/70 bg-amber-50/60 p-3.5 text-xs sm:text-sm">
              <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Your Private Verification Details (Hidden from public)
              </div>
              <dl className="mt-2 space-y-1.5 text-slate-700">
                <div>
                  <dt className="text-[11px] font-semibold uppercase text-slate-500">
                    Identifying Marks
                  </dt>
                  <dd>{secret.private_details}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase text-slate-500">
                    Expected Answer
                  </dt>
                  <dd>{secret.expected_answer}</dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Handover & Celebration Panel (for Approved / Returned) */}
      {user && approvedClaim && (
        <HandoverPanel
          item={item}
          claim={approvedClaim}
          viewer={user}
          onHandoverReturned={(title) => setReturnedItemTitle(title)}
        />
      )}

      {/* Fallback Returned celebration if closed directly without a claim */}
      {item.status === 'returned' && !approvedClaim && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
          <p className="text-base font-bold text-emerald-950">
            This item has been returned!
          </p>
          <p className="mt-1 text-sm text-emerald-800">
            Marked closed and returned by the poster.
          </p>
        </div>
      )}

      {/* Poster Claim Review Inbox for this item */}
      {isOwner && secret && pendingClaims.length > 0 && (
        <section className="space-y-3" aria-label="Claims awaiting review">
          <h2 className="text-lg font-bold text-slate-900">
            Claims to Review ({pendingClaims.length})
          </h2>
          <div className="space-y-3">
            {pendingClaims.map((claim) => (
              <ReviewClaimCard
                key={claim.id}
                claim={claim}
                item={item}
                secret={secret}
              />
            ))}
          </div>
        </section>
      )}

      {/* Possible Matches */}
      <PossibleMatchesSection itemId={item.id} />

      {claimModalOpen && (
        <ClaimSheetModal
          item={item}
          attemptsUsed={attemptsUsed}
          open={claimModalOpen}
          onClose={() => setClaimModalOpen(false)}
        />
      )}

      {isOwner && editModalOpen && (
        <EditItemModal
          item={item}
          open={editModalOpen}
          onClose={() => setEditModalOpen(false)}
        />
      )}

      {isOwner && deleteDialogOpen && (
        <DeleteReportDialog
          item={item}
          activeClaimsCount={
            claims.filter(
              (c) => c.status === 'pending' || c.status === 'approved',
            ).length
          }
          open={deleteDialogOpen}
          onClose={() => setDeleteDialogOpen(false)}
          onDeleted={() => navigate('/me', { replace: true })}
        />
      )}
    </div>
  )
}
