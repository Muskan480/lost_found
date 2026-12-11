import { formatDistanceToNow, parseISO } from 'date-fns'
import { Check, ShieldCheck, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { useDecideClaim } from '../hooks/useCampusQueries'
import type { Claim, Item, ItemSecret } from '../types'

interface ReviewClaimCardProps {
  claim: Claim
  item: Item
  secret: ItemSecret
  showItemLink?: boolean
}

export function ReviewClaimCard({
  claim,
  item,
  secret,
  showItemLink = false,
}: ReviewClaimCardProps) {
  const decideClaim = useDecideClaim()
  const [rejecting, setRejecting] = useState(false)
  const [rejectReason, setRejectReason] = useState('')

  const handleApprove = async () => {
    try {
      await decideClaim.mutateAsync({
        claimId: claim.id,
        decision: 'approved',
      })
      toast.success(
        'Claim approved! Handover code and contact instructions are now active.',
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Approval failed.')
    }
  }

  const handleReject = async () => {
    try {
      await decideClaim.mutateAsync({
        claimId: claim.id,
        decision: 'rejected',
        rejectReason: rejectReason.trim() || undefined,
      })
      toast.success('Claim declined. The claimant has been notified.')
      setRejecting(false)
      setRejectReason('')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not reject claim.')
    }
  }

  return (
    <div className="rounded-xl border border-slate-200/90 bg-slate-50/90 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          {showItemLink && (
            <Link
              to={`/items/${item.id}`}
              className="text-sm font-semibold text-blue-700 hover:underline"
            >
              {item.title}
            </Link>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-slate-900">
              {claim.claimant?.full_name ?? 'Campus Member'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200/80 bg-emerald-50/80 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Verified college
            </span>
          </div>
        </div>
        <span className="text-xs text-slate-500">
          {formatDistanceToNow(parseISO(claim.created_at), { addSuffix: true })}
        </span>
      </div>

      <p className="mt-2.5 text-xs font-medium text-slate-500">
        Question: <span className="text-slate-700">{item.verification_question}</span>
      </p>

      {/* Side-by-side comparison */}
      <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
        <div className="rounded-lg border border-blue-200/80 bg-white/90 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-800">
            Claimant&apos;s Answer
          </p>
          <p className="mt-1 text-sm font-medium text-slate-900">
            {claim.answer}
          </p>
        </div>

        <div className="rounded-lg border border-amber-200/80 bg-white/90 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-800">
            Your Expected Answer
          </p>
          <p className="mt-1 text-sm text-slate-800">{secret.expected_answer}</p>
        </div>
      </div>

      {claim.proof_photo && (
        <div className="mt-3">
          <p className="mb-1 text-xs font-medium text-slate-600">
            Attached Proof Photo
          </p>
          <img
            src={claim.proof_photo}
            alt="Proof provided by claimant"
            className="h-32 w-48 rounded-lg border border-slate-200 object-cover"
          />
        </div>
      )}

      {rejecting ? (
        <div className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-white p-3">
          <label
            htmlFor={`reject-reason-${claim.id}`}
            className="block text-xs font-medium text-slate-700"
          >
            Optional reason (helps genuine owners retry accurately)
          </label>
          <input
            id={`reject-reason-${claim.id}`}
            type="text"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g. Sticker color didn't match"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={decideClaim.isPending}
              onClick={() => void handleReject()}
              className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {decideClaim.isPending ? 'Declining...' : 'Confirm Decline'}
            </button>
            <button
              type="button"
              onClick={() => setRejecting(false)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3.5 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={decideClaim.isPending}
            onClick={() => void handleApprove()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-60 sm:text-sm"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            Approve Claim
          </button>
          <button
            type="button"
            disabled={decideClaim.isPending}
            onClick={() => setRejecting(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700 sm:text-sm"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Decline
          </button>
        </div>
      )}
    </div>
  )
}
