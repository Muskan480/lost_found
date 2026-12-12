import imageCompression from 'browser-image-compression'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  HelpCircle,
  ImagePlus,
  Lock,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { toast } from 'sonner'
import { APP_CONFIG } from '../config'
import { useAuth } from '../hooks/useAuth'
import { useSubmitClaim } from '../hooks/useCampusQueries'
import type { ContactMethod, Item } from '../types'

interface ClaimSheetModalProps {
  item: Item
  attemptsUsed: number
  open: boolean
  onClose: () => void
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Failed to read image'))
    }
    reader.onerror = () => reject(new Error('Failed to read image'))
    reader.readAsDataURL(blob)
  })
}

const STEP_LABELS = ['Read Question', 'Your Proof', 'Review & Submit'] as const

export function ClaimSheetModal({
  item,
  attemptsUsed,
  open,
  onClose,
}: ClaimSheetModalProps) {
  const { user } = useAuth()
  const submitClaim = useSubmitClaim()

  const [step, setStep] = useState(1)
  const [answer, setAnswer] = useState('')
  const [proofPhoto, setProofPhoto] = useState<string | null>(null)
  const [contactMethod, setContactMethod] =
    useState<ContactMethod>('security_desk')
  const [contactValue, setContactValue] = useState(user?.email ?? '')
  const [compressing, setCompressing] = useState(false)
  const galleryInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  if (!open) return null

  const isFoundPost = item.type === 'found'
  const modalTitle = isFoundPost ? 'Verify Ownership' : 'Report You Found This'
  const attemptNum = Math.min(attemptsUsed + 1, APP_CONFIG.maxClaimAttempts)

  const handleProofFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setCompressing(true)
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 0.35,
        maxWidthOrHeight: 1280,
        initialQuality: 0.7,
        useWebWorker: true,
      })
      const url = await readBlobAsDataUrl(compressed)
      setProofPhoto(url)
      toast.success('Proof photo attached.')
    } catch {
      const fallbackUrl = await readBlobAsDataUrl(file)
      setProofPhoto(fallbackUrl)
    } finally {
      setCompressing(false)
      e.target.value = ''
    }
  }

  const handleStepTwoNext = () => {
    if (answer.trim().length < 3) {
      toast.error('Please enter your answer to the verification question.')
      return
    }
    if (contactMethod !== 'security_desk' && !contactValue.trim()) {
      toast.error(
        contactMethod === 'email'
          ? 'Please enter your contact email.'
          : 'Please enter your phone or WhatsApp number.',
      )
      return
    }
    setStep(3)
  }

  const handleSubmit = async () => {
    try {
      await submitClaim.mutateAsync({
        item_id: item.id,
        answer: answer.trim(),
        proof_photo: proofPhoto,
        contact_method: contactMethod,
        contact_value:
          contactMethod === 'security_desk'
            ? APP_CONFIG.securityPickupPoint.label
            : contactValue.trim(),
      })
      toast.success('Verification claim submitted! The poster has been notified.')
      onClose()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not submit claim.')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="claim-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-slate-50 shadow-xl sm:max-w-lg sm:rounded-xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200/80 bg-slate-50/95 px-4 py-3.5 backdrop-blur-xs">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-700">
              Attempt {attemptNum} of {APP_CONFIG.maxClaimAttempts}
            </p>
            <h2
              id="claim-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              {modalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close verification dialog"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Step progress */}
        <div className="grid grid-cols-3 gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3">
          {STEP_LABELS.map((label, idx) => {
            const num = idx + 1
            const active = step === num
            const done = step > num
            return (
              <div key={label} className="space-y-1">
                <div
                  className={`h-1.5 rounded-full ${
                    done
                      ? 'bg-emerald-500'
                      : active
                        ? 'bg-blue-600'
                        : 'bg-slate-200'
                  }`}
                />
                <p
                  className={`text-[11px] font-medium ${
                    active ? 'text-blue-700' : 'text-slate-500'
                  }`}
                >
                  {num}. {label}
                </p>
              </div>
            )
          })}
        </div>

        <div className="space-y-4 p-5">
          {/* STEP 1: READ QUESTION */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-xs font-medium text-slate-500">
                  {item.category} • {item.location}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {item.title}
                </p>
              </div>

              <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-900">
                  <HelpCircle className="h-4 w-4 text-blue-600" aria-hidden="true" />
                  Poster&apos;s Verification Question
                </div>
                <p className="mt-2 text-base font-medium text-slate-900">
                  {item.verification_question}
                </p>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-900">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>
                  Your contact details stay hidden until the poster approves. Only
                  your answer and optional proof photo are shown for review.
                </span>
              </div>
            </div>
          )}

          {/* STEP 2: ANSWER + PROOF + CONTACT */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="rounded-xl bg-blue-50/60 p-3 text-xs text-blue-950">
                <span className="font-semibold">Question: </span>
                {item.verification_question}
              </div>

              <div>
                <label
                  htmlFor="claim-answer"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Your Answer *
                </label>
                <textarea
                  id="claim-answer"
                  rows={3}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Describe the exact detail only the owner/finder would know..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-sm font-medium text-slate-700">
                  Optional Proof Photo (e.g. receipt, matching photo)
                </span>
                {proofPhoto ? (
                  <div className="relative overflow-hidden rounded-xl border border-slate-200">
                    <img
                      src={proofPhoto}
                      alt="Claim proof preview"
                      className="h-36 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setProofPhoto(null)}
                      aria-label="Remove proof photo"
                      className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-rose-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <div>
                    <input
                      ref={galleryInputRef}
                      type="file"
                      accept="image/*"
                      disabled={compressing}
                      onChange={handleProofFile}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={compressing}
                      onClick={() => galleryInputRef.current?.click()}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-4 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50/40 disabled:opacity-50"
                    >
                      <ImagePlus className="h-4 w-4 text-blue-600" aria-hidden="true" />
                      <span>
                        {compressing
                          ? 'Compressing...'
                          : 'Choose from Gallery (optional)'}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="claim-contact-method"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Preferred Handover Contact
                </label>
                <select
                  id="claim-contact-method"
                  value={contactMethod}
                  onChange={(e) =>
                    setContactMethod(e.target.value as ContactMethod)
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                >
                  <option value="security_desk">
                    Security Desk only (keep contact hidden)
                  </option>
                  <option value="email">College Email</option>
                  <option value="phone">Phone / WhatsApp</option>
                </select>

                {contactMethod !== 'security_desk' && (
                  <input
                    type={contactMethod === 'email' ? 'email' : 'tel'}
                    value={contactValue}
                    onChange={(e) => setContactValue(e.target.value)}
                    aria-label="Contact details"
                    placeholder={
                      contactMethod === 'email'
                        ? user?.email ?? `name@${APP_CONFIG.allowedEmailDomains[0]}`
                        : '+91 98765 43210'
                    }
                    className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                )}
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2.5 text-xs text-slate-600">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>Your contact details stay hidden until the poster approves.</span>
              </div>
            </div>
          )}

          {/* STEP 3: REVIEW & SUBMIT */}
          {step === 3 && (
            <div className="space-y-3.5">
              <p className="text-sm text-slate-600">
                Review your verification details before submitting:
              </p>

              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Question
                  </p>
                  <p className="mt-0.5 text-slate-800">
                    {item.verification_question}
                  </p>
                </div>

                <div className="border-t border-slate-200/80 pt-2.5">
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Your Answer
                  </p>
                  <p className="mt-0.5 font-medium text-slate-900">{answer}</p>
                </div>

                {proofPhoto && (
                  <div className="border-t border-slate-200/80 pt-2.5">
                    <p className="mb-1.5 text-xs font-semibold uppercase text-slate-500">
                      Attached Proof
                    </p>
                    <img
                      src={proofPhoto}
                      alt="Attached claim proof"
                      className="h-28 w-44 rounded-xl border border-slate-200 object-cover"
                    />
                  </div>
                )}

                <div className="border-t border-slate-200/80 pt-2.5">
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Contact After Approval
                  </p>
                  <p className="mt-0.5 text-slate-800">
                    {contactMethod === 'security_desk'
                      ? APP_CONFIG.securityPickupPoint.label
                      : `${contactMethod === 'email' ? 'Email' : 'Phone/WhatsApp'}: ${contactValue}`}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            )}

            {step === 1 && (
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Answer Question
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            {step === 2 && (
              <button
                type="button"
                onClick={handleStepTwoNext}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Review
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            {step === 3 && (
              <button
                type="button"
                disabled={submitClaim.isPending}
                onClick={() => void handleSubmit()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                {submitClaim.isPending ? 'Submitting...' : 'Submit Claim'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
