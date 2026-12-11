import { X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { APP_CONFIG, type CampusLocation } from '../config'
import { useUpdateItem } from '../hooks/useCampusQueries'
import type { HandoverMethod, Item } from '../types'

interface EditItemModalProps {
  item: Item
  open: boolean
  onClose: () => void
}

export function EditItemModal({ item, open, onClose }: EditItemModalProps) {
  const updateItem = useUpdateItem()
  const [title, setTitle] = useState(item.title)
  const [description, setDescription] = useState(item.description)
  const [location, setLocation] = useState<CampusLocation>(item.location)
  const [locationDetail, setLocationDetail] = useState(
    item.location_detail ?? '',
  )
  const [question, setQuestion] = useState(item.verification_question)
  const [handoverMethod, setHandoverMethod] = useState<HandoverMethod>(
    item.handover_method,
  )

  if (!open) return null

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (title.trim().length < 3 || description.trim().length < 10) {
      toast.error('Please keep title (>= 3 chars) and description (>= 10 chars).')
      return
    }
    try {
      await updateItem.mutateAsync({
        id: item.id,
        input: {
          title: title.trim(),
          description: description.trim(),
          location,
          location_detail: locationDetail.trim(),
          verification_question: question.trim(),
          handover_method: handoverMethod,
        },
      })
      toast.success('Report updated.')
      onClose()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed.')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-item-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="max-h-[90vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:max-w-lg sm:rounded-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="edit-item-title" className="text-lg font-bold text-slate-900">
            Edit Report
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit modal"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="edit-title"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Title
            </label>
            <input
              id="edit-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-location"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Location
              </label>
              <select
                id="edit-location"
                value={location}
                onChange={(e) => setLocation(e.target.value as CampusLocation)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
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
                htmlFor="edit-handover"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Handover
              </label>
              <select
                id="edit-handover"
                value={handoverMethod}
                onChange={(e) =>
                  setHandoverMethod(e.target.value as HandoverMethod)
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="security_desk">Security Desk</option>
                <option value="direct">Direct Meet</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-location-detail"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Specific Spot
            </label>
            <input
              id="edit-location-detail"
              type="text"
              value={locationDetail}
              onChange={(e) => setLocationDetail(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="edit-description"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Public Description
            </label>
            <textarea
              id="edit-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="edit-question"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Verification Question
            </label>
            <input
              id="edit-question"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updateItem.isPending}
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {updateItem.isPending ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
