import {
  CheckCircle2,
  Copy,
  KeyRound,
  Mail,
  Phone,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { APP_CONFIG } from '../config'
import { useConfirmHandover, useReopenItem } from '../hooks/useCampusQueries'
import type { Claim, Item, Profile } from '../types'
import { ClaimProgressStepper } from './ClaimProgressStepper'

interface HandoverPanelProps {
  item: Item
  claim: Claim
  viewer: Profile
  onHandoverReturned?: (itemTitle: string) => void
}

export function HandoverPanel({
  item,
  claim,
  viewer,
  onHandoverReturned,
}: HandoverPanelProps) {
  const confirmHandover = useConfirmHandover()
  const reopenItem = useReopenItem()
  const [codeInput, setCodeInput] = useState('')

  const isPoster = viewer.id === item.owner_id
  const isClaimant = viewer.id === claim.claimant_id
  const isSecurity = viewer.role === 'security'

  // Owner of physical item receives it and holds the 6-digit code.
  // Found post: claimant = owner, poster = holder.
  // Lost post: poster = owner, claimant = holder.
  const isItemOwner = item.type === 'found' ? isClaimant : isPoster
  const canConfirmReturn =
    isSecurity || (item.type === 'found' ? isPoster : isClaimant)

  const handleConfirm = async (e: FormEvent) => {
    e.preventDefault()
    if (codeInput.trim().length < 6) {
      toast.error('Enter the 6-digit handover code.')
      return
    }
    try {
      await confirmHandover.mutateAsync({
        itemId: item.id,
        handoverCode: codeInput.trim(),
      })
      onHandoverReturned?.(item.title)
      toast.success('Handover complete! Item marked Returned.')
      setCodeInput('')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid handover code.')
    }
  }

  const handleCopyCode = async () => {
    if (!claim.handover_code) return
    try {
      await navigator.clipboard.writeText(claim.handover_code)
      toast.success('Handover code copied.')
    } catch {
      toast.info(`Handover code: ${claim.handover_code}`)
    }
  }

  const handleReopen = async () => {
    try {
      await reopenItem.mutateAsync(item.id)
      toast.success('Listing reopened for new claims.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not reopen item.')
    }
  }

  if (item.status === 'returned') {
    return (
      <div className="space-y-3 rounded-xl border border-emerald-200/80 bg-slate-50/95 p-4 sm:p-5">
        <ClaimProgressStepper
          claimStatus={claim.status}
          itemStatus={item.status}
        />
        <div className="flex flex-col items-center gap-1.5 rounded-lg border border-emerald-200/80 bg-emerald-50/70 p-4 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-700 text-white">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="text-base font-semibold text-emerald-950">
            Handover Complete &mdash; Safely Returned!
          </h3>
          <p className="max-w-md text-xs leading-relaxed text-emerald-900 sm:text-sm">
            Handover code verified. This item has been reunited with its rightful
            owner at {APP_CONFIG.collegeName}.
          </p>
          <p className="text-[11px] text-emerald-800/80">
            This report and its photos are automatically cleaned up shortly to
            free storage, while your campus reunited count stays updated.
          </p>
        </div>
      </div>
    )
  }

  const contact = claim.other_party_contact

  return (
    <div className="space-y-3.5 rounded-xl border border-slate-200/90 bg-slate-50/95 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          <h3 className="text-base font-bold text-slate-900">
            Claim Approved — Ready for Handover
          </h3>
        </div>
      </div>

      <ClaimProgressStepper
        claimStatus={claim.status}
        itemStatus={item.status}
      />

      {/* Contact / Pickup Info */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {item.handover_method === 'security_desk'
            ? 'Pickup Point & Contact'
            : 'Unlocked Contact Details'}
        </p>

        {contact ? (
          <div className="mt-2 flex items-center gap-2.5 font-medium text-slate-900">
            {contact.method === 'email' && (
              <>
                <Mail className="h-4 w-4 text-blue-600" aria-hidden="true" />
                <a
                  href={`mailto:${contact.value}`}
                  className="text-blue-700 hover:underline"
                >
                  {contact.value}
                </a>
              </>
            )}
            {contact.method === 'phone' && (
              <>
                <Phone className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>{contact.value}</span>
              </>
            )}
            {contact.method === 'security_desk' && (
              <>
                <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>{contact.value}</span>
              </>
            )}
          </div>
        ) : (
          <p className="mt-1.5 text-slate-700">
            {APP_CONFIG.securityPickupPoint.label}
          </p>
        )}
      </div>

      {/* Owner sees 6-digit code */}
      {isItemOwner && claim.handover_code && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-center">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-blue-900">
            <KeyRound className="h-4 w-4 text-blue-600" aria-hidden="true" />
            Your 6-Digit Handover Code
          </div>
          <div className="mt-2 flex items-center justify-center gap-2">
            <span className="rounded-xl border border-blue-200 bg-white px-5 py-2 font-mono text-2xl font-bold tracking-[0.25em] text-slate-900 shadow-xs">
              {claim.handover_code}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyCode()}
              aria-label="Copy handover code"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-200 bg-white text-blue-700 hover:bg-blue-50"
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-2 text-xs text-blue-900">
            Share this code with the{' '}
            {item.handover_method === 'security_desk'
              ? 'Security Desk / holder'
              : 'holder'}{' '}
            only when you physically receive your item.
          </p>
        </div>
      )}

      {/* Holder or Security enters 6-digit code */}
      {canConfirmReturn && (
        <form
          onSubmit={handleConfirm}
          className="space-y-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4"
        >
          <label
            htmlFor={`handover-code-${item.id}`}
            className="block text-xs font-semibold uppercase tracking-wide text-emerald-900"
          >
            Enter Owner&apos;s 6-Digit Handover Code
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id={`handover-code-${item.id}`}
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, ''))}
              placeholder="e.g. 482915"
              className="flex-1 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 font-mono text-base tracking-widest text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={confirmHandover.isPending}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60"
            >
              {confirmHandover.isPending
                ? 'Verifying...'
                : 'Confirm Returned'}
            </button>
          </div>
        </form>
      )}

      {isPoster && (
        <div className="flex justify-end border-t border-slate-100 pt-3">
          <button
            type="button"
            disabled={reopenItem.isPending}
            onClick={() => void handleReopen()}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Handover didn&apos;t happen? Reopen listing
          </button>
        </div>
      )}
    </div>
  )
}
