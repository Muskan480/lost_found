import { Check, Clock, XCircle } from 'lucide-react'
import type { ClaimStatus, ItemStatus } from '../types'

const STEPS = [
  'Submitted',
  'Under review',
  'Approved',
  'Handover',
  'Returned',
] as const

interface ClaimProgressStepperProps {
  claimStatus: ClaimStatus
  itemStatus: ItemStatus
  rejectReason?: string | null
}

export function ClaimProgressStepper({
  claimStatus,
  itemStatus,
  rejectReason,
}: ClaimProgressStepperProps) {
  if (claimStatus === 'rejected' || claimStatus === 'withdrawn') {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-sm">
        <div className="flex items-center gap-2 font-semibold text-rose-900">
          <XCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>
            {claimStatus === 'rejected'
              ? 'Verification Not Approved'
              : 'Claim Withdrawn'}
          </span>
        </div>
        {rejectReason && (
          <p className="mt-1 text-xs text-rose-800">Reason: {rejectReason}</p>
        )}
      </div>
    )
  }

  let completedCount = 1
  let activeIndex = 1 // Under review

  if (itemStatus === 'returned' && claimStatus === 'approved') {
    completedCount = 5
    activeIndex = -1
  } else if (claimStatus === 'approved') {
    completedCount = 3
    activeIndex = 3 // Handover
  }

  return (
    <div aria-label="Claim progress" className="w-full">
      <ol className="grid grid-cols-5 gap-1.5">
        {STEPS.map((label, idx) => {
          const isDone = idx < completedCount
          const isActive = idx === activeIndex
          return (
            <li key={label} className="flex flex-col items-center text-center">
              <div className="flex w-full items-center">
                <div
                  className={`h-0.5 flex-1 ${
                    idx === 0
                      ? 'bg-transparent'
                      : idx <= completedCount - 1 || isActive
                        ? 'bg-emerald-500'
                        : 'bg-slate-200'
                  }`}
                />
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition ${
                    isDone
                      ? 'bg-emerald-600 text-white'
                      : isActive
                        ? 'border-2 border-blue-600 bg-blue-50 text-blue-700'
                        : 'border border-slate-300 bg-white text-slate-400'
                  }`}
                >
                  {isDone ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : isActive ? (
                    <Clock className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    idx + 1
                  )}
                </span>
                <div
                  className={`h-0.5 flex-1 ${
                    idx === STEPS.length - 1
                      ? 'bg-transparent'
                      : idx < completedCount - 1
                        ? 'bg-emerald-500'
                        : 'bg-slate-200'
                  }`}
                />
              </div>
              <span
                className={`mt-1.5 text-[10px] leading-tight font-medium sm:text-[11px] ${
                  isDone
                    ? 'text-emerald-800'
                    : isActive
                      ? 'font-semibold text-blue-700'
                      : 'text-slate-400'
                }`}
              >
                {label}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
