import { zodResolver } from '@hookform/resolvers/zod'
import imageCompression from 'browser-image-compression'
import { format } from 'date-fns'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  HandHeart,
  ImagePlus,
  Lock,
  Search,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { DemoLoginButtons } from '../components/DemoLoginButtons'
import { APP_CONFIG, type CampusLocation, type ItemCategory } from '../config'
import { useAuth } from '../hooks/useAuth'
import { useCreateItem } from '../hooks/useCampusQueries'
import type { ContactMethod, HandoverMethod, ItemType } from '../types'

const DRAFT_KEY = 'campusfind_report_draft_v1'

function todayDateInput(): string {
  return format(new Date(), 'yyyy-MM-dd')
}

const reportSchema = z
  .object({
    type: z.enum(['lost', 'found']),
    title: z
      .string()
      .trim()
      .min(3, 'Enter a concise item title (at least 3 characters).')
      .max(90, 'Keep the title under 90 characters.'),
    category: z.enum(APP_CONFIG.categories as [ItemCategory, ...ItemCategory[]]),
    description: z
      .string()
      .trim()
      .min(10, 'Add a helpful public description (at least 10 characters).')
      .max(500, 'Keep public description under 500 characters.'),
    location: z.enum(
      APP_CONFIG.campusLocations as [CampusLocation, ...CampusLocation[]],
    ),
    location_detail: z.string().max(120).optional(),
    occurred_at: z
      .string()
      .min(1, 'Select when this happened.')
      .refine((val) => val <= todayDateInput(), {
        message: 'Date cannot be in the future.',
      }),
    photos: z.array(z.string()).max(APP_CONFIG.maxPhotosPerItem),
    private_details: z
      .string()
      .trim()
      .min(5, 'Add private identifying marks so only the real owner can verify.'),
    verification_question: z
      .string()
      .trim()
      .min(8, 'Ask a clear verification question (at least 8 characters).'),
    expected_answer: z
      .string()
      .trim()
      .min(2, 'Provide the expected private answer.'),
    handover_method: z.enum(['security_desk', 'direct']),
    contact_method: z.enum(['security_desk', 'email', 'phone']),
    contact_value: z.string().trim(),
  })
  .superRefine((data, ctx) => {
    if (data.contact_method !== 'security_desk' && !data.contact_value.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['contact_value'],
        message:
          data.contact_method === 'email'
            ? 'Enter your contact email.'
            : 'Enter your phone / WhatsApp number.',
      })
    }
  })

type ReportFormValues = z.infer<typeof reportSchema>

const STEP_TITLES = [
  'Lost or Found',
  'Item Details',
  'Photos',
  'Verify & Handover',
] as const

function buildEmptyValues(
  type: ItemType,
  defaultEmail: string,
): ReportFormValues {
  return {
    type,
    title: '',
    category: 'Electronics',
    description: '',
    location: 'Library',
    location_detail: '',
    occurred_at: todayDateInput(),
    photos: [],
    private_details: '',
    verification_question: '',
    expected_answer: '',
    handover_method: 'security_desk',
    contact_method: 'security_desk',
    contact_value: defaultEmail,
  }
}

function getInitialValues(defaultEmail: string): ReportFormValues {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ReportFormValues>
      return {
        type: parsed.type === 'lost' ? 'lost' : 'found',
        title: parsed.title ?? '',
        category: parsed.category ?? 'Electronics',
        description: parsed.description ?? '',
        location: parsed.location ?? 'Library',
        location_detail: parsed.location_detail ?? '',
        occurred_at: parsed.occurred_at ?? todayDateInput(),
        photos: Array.isArray(parsed.photos) ? parsed.photos : [],
        private_details: parsed.private_details ?? '',
        verification_question: parsed.verification_question ?? '',
        expected_answer: parsed.expected_answer ?? '',
        handover_method: parsed.handover_method ?? 'security_desk',
        contact_method: parsed.contact_method ?? 'security_desk',
        contact_value: parsed.contact_value ?? defaultEmail,
      }
    }
  } catch {
    // Ignore invalid draft
  }

  return buildEmptyValues('found', defaultEmail)
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Failed to read image file'))
    }
    reader.onerror = () => reject(new Error('Failed to read image file'))
    reader.readAsDataURL(blob)
  })
}

export function ReportPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const createItem = useCreateItem()
  const [step, setStep] = useState(1)
  const [compressing, setCompressing] = useState(false)

  const galleryInputRef = useRef<HTMLInputElement | null>(null)

  const form = useForm<ReportFormValues>({
    resolver: zodResolver(reportSchema),
    defaultValues: getInitialValues(user?.email ?? ''),
    mode: 'onTouched',
  })

  const watchedAll = useWatch({ control: form.control })

  // Autosave draft to localStorage
  useEffect(() => {
    if (!user) return
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(watchedAll))
    } catch {
      // Ignore quota errors
    }
  }, [watchedAll, user])

  // Populate email when user signs in if contact_value is empty
  useEffect(() => {
    if (user?.email && !form.getValues('contact_value')) {
      form.setValue('contact_value', user.email)
    }
  }, [user?.email, form])

  if (!user) {
    return (
      <div className="mx-auto max-w-lg space-y-5 py-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            Sign in to report an item
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            CampusFind verifies posters using their college email so students can
            trust every listing.
          </p>
          <div className="mt-5">
            <Link
              to="/auth?redirect=/report"
              className="inline-flex w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Sign in with college email
            </Link>
          </div>
        </div>
        <DemoLoginButtons />
      </div>
    )
  }

  const currentType = (watchedAll.type ?? 'found') as ItemType
  const isLost = currentType === 'lost'
  const currentCategory = (watchedAll.category ?? 'Electronics') as ItemCategory
  const currentPhotos = watchedAll.photos ?? []
  const currentHandover = (watchedAll.handover_method ??
    'security_desk') as HandoverMethod
  const currentContactMethod = (watchedAll.contact_method ??
    'security_desk') as ContactMethod

  const handleSelectType = (nextType: ItemType) => {
    if (nextType === currentType) {
      form.setValue('type', nextType, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      })
      return
    }

    // Clear old draft when switching Lost <-> Found so form never stays stuck on old type
    try {
      window.localStorage.removeItem(DRAFT_KEY)
    } catch {
      // Ignore storage error
    }
    form.reset(buildEmptyValues(nextType, user.email))
  }

  const handleNext = async () => {
    if (step === 1) {
      const ok = await form.trigger(['type'])
      if (ok) setStep(2)
      return
    }
    if (step === 2) {
      const ok = await form.trigger([
        'title',
        'category',
        'description',
        'location',
        'location_detail',
        'occurred_at',
      ])
      if (ok) setStep(3)
      return
    }
    if (step === 3) {
      setStep(4)
    }
  }

  const handlePhotoFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    const existing = form.getValues('photos')
    const remainingSlots = APP_CONFIG.maxPhotosPerItem - existing.length
    if (remainingSlots <= 0) {
      toast.error(`Maximum ${APP_CONFIG.maxPhotosPerItem} photos allowed.`)
      e.target.value = ''
      return
    }

    const selected = Array.from(files).slice(0, remainingSlots)
    setCompressing(true)
    try {
      const compressedUrls = await Promise.all(
        selected.map(async (file) => {
          try {
            const compressed = await imageCompression(file, {
              maxSizeMB: 0.25,
              maxWidthOrHeight: 1200,
              useWebWorker: true,
            })
            return await readBlobAsDataUrl(compressed)
          } catch {
            return await readBlobAsDataUrl(file)
          }
        }),
      )
      form.setValue('photos', [...existing, ...compressedUrls], {
        shouldDirty: true,
      })
      toast.success(
        `Added ${compressedUrls.length} compressed ${
          compressedUrls.length === 1 ? 'photo' : 'photos'
        }.`,
      )
    } catch {
      toast.error('Could not process selected photo.')
    } finally {
      setCompressing(false)
      e.target.value = ''
    }
  }

  const removePhoto = (index: number) => {
    const next = form.getValues('photos').filter((_, idx) => idx !== index)
    form.setValue('photos', next, { shouldDirty: true })
  }

  const clearDraft = () => {
    try {
      window.localStorage.removeItem(DRAFT_KEY)
    } catch {
      // Ignore storage error
    }
    form.reset(buildEmptyValues('found', user.email))
    setStep(1)
    toast.success('Draft cleared.')
  }

  const onSubmit = async (values: ReportFormValues) => {
    try {
      const occurredAtIso =
        values.occurred_at === todayDateInput()
          ? new Date().toISOString()
          : new Date(`${values.occurred_at}T12:00:00`).toISOString()

      const created = await createItem.mutateAsync({
        type: values.type,
        title: values.title,
        category: values.category,
        description: values.description,
        location: values.location,
        location_detail: values.location_detail,
        occurred_at: occurredAtIso,
        photos: values.photos,
        private_details: values.private_details,
        verification_question: values.verification_question,
        expected_answer: values.expected_answer,
        handover_method: values.handover_method,
        contact_method: values.contact_method,
        contact_value:
          values.contact_method === 'security_desk'
            ? APP_CONFIG.securityPickupPoint.label
            : values.contact_value,
      })
      try {
        window.localStorage.removeItem(DRAFT_KEY)
      } catch {
        // Ignore storage error
      }
      toast.success(
        `${values.type === 'lost' ? 'Lost' : 'Found'} report published!`,
      )
      navigate(`/items/${created.id}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to publish report.')
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">
              Report an Item
            </h1>
            <span
              className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                isLost
                  ? 'bg-amber-100/90 text-amber-900'
                  : 'bg-blue-100/80 text-blue-800'
              }`}
            >
              {isLost ? 'Lost Item' : 'Found Item'}
            </span>
          </div>
          <p className="text-xs text-slate-500 sm:text-sm">
            Step {step} of 4 — {STEP_TITLES[step - 1]} (draft autosaved)
          </p>
        </div>
        <button
          type="button"
          onClick={clearDraft}
          className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-200/70 hover:text-slate-800"
        >
          Reset draft
        </button>
      </div>

      {/* Progress bar */}
      <div aria-label="Report progress" className="space-y-1.5">
        <div className="grid grid-cols-4 gap-2">
          {STEP_TITLES.map((label, idx) => {
            const stepNum = idx + 1
            const active = stepNum === step
            const done = stepNum < step
            return (
              <div key={label} className="space-y-1">
                <div
                  className={`h-1.5 rounded-full transition-all ${
                    done
                      ? 'bg-emerald-600'
                      : active
                        ? isLost
                          ? 'bg-amber-500'
                          : 'bg-blue-700'
                        : 'bg-slate-300/70'
                  }`}
                />
                <p
                  className={`truncate text-[11px] font-medium ${
                    active
                      ? isLost
                        ? 'text-amber-800'
                        : 'text-blue-800'
                      : 'text-slate-500'
                  }`}
                >
                  {stepNum}. {label}
                </p>
              </div>
            )
          })}
        </div>
      </div>

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="rounded-xl border border-slate-200/90 bg-slate-50/90 p-4 sm:p-6"
        noValidate
      >
        {/* STEP 1: TYPE */}
        {step === 1 && (
          <div className="space-y-3.5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Did you find or lose this item?
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
                Choose one below to tailor the report form and verification flow.
              </p>
            </div>

            <div
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
              role="radiogroup"
              aria-label="Report type"
            >
              <button
                type="button"
                role="radio"
                aria-checked={currentType === 'found'}
                onClick={() => handleSelectType('found')}
                className={`relative flex flex-col items-start rounded-xl border-2 p-4 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                  currentType === 'found'
                    ? 'border-blue-700 bg-blue-50/60 ring-1 ring-blue-700/20'
                    : 'border-slate-200 bg-white/80 hover:border-blue-300 hover:bg-white'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700 text-white">
                    <HandHeart className="h-4 w-4" aria-hidden="true" />
                  </span>
                  {currentType === 'found' && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-2 py-0.5 text-[11px] font-semibold text-white">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      Selected
                    </span>
                  )}
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900 sm:text-base">
                  I Found Something
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  Post what you found and verify the real owner before handing it
                  over.
                </p>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={currentType === 'lost'}
                onClick={() => handleSelectType('lost')}
                className={`relative flex flex-col items-start rounded-xl border-2 p-4 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
                  currentType === 'lost'
                    ? 'border-amber-500 bg-amber-50/70 ring-1 ring-amber-500/25'
                    : 'border-slate-200 bg-white/80 hover:border-amber-300 hover:bg-white'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500 text-white">
                    <Search className="h-4 w-4" aria-hidden="true" />
                  </span>
                  {currentType === 'lost' && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-white">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      Selected
                    </span>
                  )}
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900 sm:text-base">
                  I Lost Something
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  Alert the campus community and verify anyone who claims to
                  have found it.
                </p>
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: DETAILS */}
        {step === 2 && (
          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="report-title"
                className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
              >
                {isLost ? 'What did you lose? *' : 'What did you find? *'}
              </label>
              <input
                id="report-title"
                type="text"
                placeholder={
                  isLost
                    ? 'e.g. Black Sony Headphones lost near Library'
                    : 'e.g. Black Sony Headphones, Student ID Card'
                }
                {...form.register('title')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
              />
              {form.formState.errors.title && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {form.formState.errors.title.message}
                </p>
              )}
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="report-category"
                  className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
                >
                  Category *
                </label>
                <select
                  id="report-category"
                  {...form.register('category')}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {APP_CONFIG.categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="report-date"
                  className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
                >
                  {isLost ? 'Date Lost *' : 'Date Found *'}
                </label>
                <input
                  id="report-date"
                  type="date"
                  max={todayDateInput()}
                  {...form.register('occurred_at')}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                {form.formState.errors.occurred_at && (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {form.formState.errors.occurred_at.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="report-location"
                  className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
                >
                  {isLost ? 'Where did you lose it? *' : 'Where did you find it? *'}
                </label>
                <select
                  id="report-location"
                  {...form.register('location')}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {APP_CONFIG.campusLocations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="report-location-detail"
                  className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
                >
                  Specific Spot (optional)
                </label>
                <input
                  id="report-location-detail"
                  type="text"
                  placeholder="e.g. 2nd floor reading table 14"
                  {...form.register('location_detail')}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="report-description"
                className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
              >
                Public Description *
              </label>
              <div className="mb-2 flex items-start gap-2 rounded-lg border border-amber-300/60 bg-amber-50/70 p-2.5 text-xs text-amber-900">
                <AlertTriangle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600"
                  aria-hidden="true"
                />
                <span>
                  <strong>Keep secret marks out of here:</strong> Do not write
                  serial numbers, stickers, ID digits, or lockscreen details in
                  the public description.
                </span>
              </div>
              <textarea
                id="report-description"
                rows={3}
                placeholder={
                  isLost
                    ? 'Describe general appearance and where you last remember having it...'
                    : 'Describe general appearance and where it was seen...'
                }
                {...form.register('description')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
              />
              {form.formState.errors.description && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {form.formState.errors.description.message}
                </p>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: PHOTOS */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Add Photos (up to {APP_CONFIG.maxPhotosPerItem})
              </h2>
              <p className="text-sm text-slate-600">
                {isLost
                  ? 'Add reference photos of your lost item if you have any. '
                  : 'Add photos of the item you found. '}
                Photos are compressed automatically on your device before upload.
              </p>
            </div>

            {currentCategory === 'ID Cards' && (
              <div className="flex items-start gap-2.5 rounded-xl border border-violet-200 bg-violet-50 p-3.5 text-xs text-violet-900">
                <Lock
                  className="mt-0.5 h-4 w-4 shrink-0 text-violet-700"
                  aria-hidden="true"
                />
                <span>
                  <strong>ID Card Privacy Shield:</strong> Photos of ID Cards
                  are stored privately and never shown publicly. Only you,
                  Security Desk, and an approved claimant can view them.
                </span>
              </div>
            )}

            {/* Single clean gallery upload input (no capture attribute) */}
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              multiple
              aria-label="Upload photos from gallery"
              disabled={
                compressing ||
                currentPhotos.length >= APP_CONFIG.maxPhotosPerItem
              }
              onChange={handlePhotoFiles}
              className="hidden"
            />

            <button
              type="button"
              disabled={
                compressing ||
                currentPhotos.length >= APP_CONFIG.maxPhotosPerItem
              }
              onClick={() => galleryInputRef.current?.click()}
              className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-300 bg-white/80 px-4 py-5 text-slate-800 transition hover:border-blue-500 hover:bg-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100/80 text-blue-700">
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-sm font-semibold">
                {compressing ? 'Compressing...' : 'Choose from Gallery'}
              </span>
              <span className="text-xs text-slate-500">
                Select up to {APP_CONFIG.maxPhotosPerItem} photos from your device
              </span>
            </button>

            {currentPhotos.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-600">
                  Selected Photos ({currentPhotos.length}/
                  {APP_CONFIG.maxPhotosPerItem})
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {currentPhotos.map((src, idx) => (
                    <div
                      key={idx}
                      className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                    >
                      <img
                        src={src}
                        alt={`Uploaded preview ${idx + 1}`}
                        className="h-32 w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removePhoto(idx)}
                        aria-label={`Remove photo ${idx + 1}`}
                        className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/75 text-white transition hover:bg-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                No photos added yet — photos are optional, and a category
                illustration will be shown if skipped.
              </p>
            )}
          </div>
        )}

        {/* STEP 4: VERIFICATION & HANDOVER */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200 bg-white/80 p-3 text-xs">
              <p className="font-semibold text-slate-800">
                Tips for a strong verification question
              </p>
              <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                <div className="flex items-start gap-1.5 text-emerald-800">
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>
                    <strong>Good:</strong> &ldquo;What sticker is inside the
                    case?&rdquo; or &ldquo;Last 4 digits of ID?&rdquo;
                  </span>
                </div>
                <div className="flex items-start gap-1.5 text-rose-800">
                  <XCircle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600"
                    aria-hidden="true"
                  />
                  <span>
                    <strong>Avoid:</strong> &ldquo;What color is it?&rdquo; or
                    &ldquo;What brand is it?&rdquo; (easily guessed)
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="report-private-details"
                className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
              >
                Private Identifying Marks (never public) *
              </label>
              <input
                id="report-private-details"
                type="text"
                placeholder="e.g. Scuff on bottom-left corner, green lanyard clip"
                {...form.register('private_details')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              {form.formState.errors.private_details && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {form.formState.errors.private_details.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="report-question"
                className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
              >
                {isLost
                  ? 'Verification Question (shown to finders) *'
                  : 'Verification Question (shown to claimants) *'}
              </label>
              <input
                id="report-question"
                type="text"
                placeholder={
                  isLost
                    ? 'e.g. What sticker or mark is on the bottom of my item?'
                    : 'e.g. What initials or sticker are inside the cover?'
                }
                {...form.register('verification_question')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              {form.formState.errors.verification_question && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {form.formState.errors.verification_question.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="report-expected-answer"
                className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
              >
                Expected Answer (private — only you see this) *
              </label>
              <input
                id="report-expected-answer"
                type="text"
                placeholder="e.g. Blue Robotics sticker and initials R.K."
                {...form.register('expected_answer')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              {form.formState.errors.expected_answer && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {form.formState.errors.expected_answer.message}
                </p>
              )}
            </div>

            {/* Handover method */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-700 sm:text-sm">
                Handover Method *
              </span>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => form.setValue('handover_method', 'security_desk')}
                  className={`rounded-lg border-2 p-3 text-left transition ${
                    currentHandover === 'security_desk'
                      ? 'border-blue-700 bg-blue-50/50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <p className="text-sm font-semibold text-slate-900">
                    Campus Security Pickup
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {APP_CONFIG.securityPickupPoint.label}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => form.setValue('handover_method', 'direct')}
                  className={`rounded-lg border-2 p-3 text-left transition ${
                    currentHandover === 'direct'
                      ? 'border-blue-700 bg-blue-50/50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <p className="text-sm font-semibold text-slate-900">
                    Direct Campus Meet
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Coordinate in person after claim approval
                  </p>
                </button>
              </div>
            </div>

            {/* Contact preference */}
            <div className="space-y-1.5">
              <label
                htmlFor="report-contact-method"
                className="block text-xs font-medium text-slate-700 sm:text-sm"
              >
                Contact Preference (revealed only after approval)
              </label>
              <select
                id="report-contact-method"
                {...form.register('contact_method')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="security_desk">
                  Security Desk only (keep contact info private)
                </option>
                <option value="email">College Email</option>
                <option value="phone">Phone / WhatsApp</option>
              </select>

              {currentContactMethod !== 'security_desk' && (
                <div className="pt-1">
                  <input
                    type={currentContactMethod === 'email' ? 'email' : 'tel'}
                    aria-label="Contact value"
                    placeholder={
                      currentContactMethod === 'email'
                        ? user.email
                        : '+91 98765 43210'
                    }
                    {...form.register('contact_value')}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  {form.formState.errors.contact_value && (
                    <p className="mt-1 text-xs font-medium text-rose-600">
                      {form.formState.errors.contact_value.message}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Navigation footer */}
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-200/80 pt-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={() => void handleNext()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-800"
            >
              Continue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={createItem.isPending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:opacity-60"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              {createItem.isPending
                ? 'Publishing...'
                : isLost
                  ? 'Publish Lost Report'
                  : 'Publish Found Report'}
            </button>
          )}
        </div>
      </form>
    </div>
  )
}
