import { AlertTriangle, Trash2, X } from 'lucide-react'
import { useEffect } from 'react'
import { toast } from 'sonner'
import { useDeleteItem } from '../hooks/useCampusQueries'
import type { Item } from '../types'

interface DeleteReportDialogProps {
  item: Item
  activeClaimsCount?: number
  open: boolean
  onClose: () => void
  onDeleted?: () => void
}

export function DeleteReportDialog({
  item,
  activeClaimsCount = 0,
  open,
  onClose,
  onDeleted,
}: DeleteReportDialogProps) {
  const deleteItem = useDeleteItem()

  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  if (!open) return null

  const handleConfirm = async () => {
    try {
      await deleteItem.mutateAsync(item.id)
      toast.success('Report deleted successfully')
      onClose()
      onDeleted?.()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete report.')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-report-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="w-full rounded-t-3xl bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <Trash2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2
              id="delete-report-title"
              className="text-lg font-bold text-slate-900"
            >
              Delete this report?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close delete dialog"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-sm text-slate-600">
          This action cannot be undone. Are you sure you want to permanently
          delete this report?
        </p>

        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-800">
          {item.title}
        </div>

        {activeClaimsCount > 0 && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <span>
              <strong>Active claim warning:</strong> This report currently has{' '}
              {activeClaimsCount} active{' '}
              {activeClaimsCount === 1 ? 'claim' : 'claims'}. Deleting it will
              permanently cancel{' '}
              {activeClaimsCount === 1 ? 'that claim' : 'those claims'}.
            </span>
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleteItem.isPending}
            onClick={() => void handleConfirm()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-rose-700 disabled:opacity-60"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {deleteItem.isPending ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}
