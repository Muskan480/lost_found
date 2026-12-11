import { Lock, Package } from 'lucide-react'
import type { Item } from '../types'
import { createCategoryIllustration } from '../lib/illustrations'

interface ItemPhotoProps {
  item: Pick<Item, 'title' | 'category' | 'photos' | 'is_photo_redacted'>
  className?: string
  photoIndex?: number
}

export function ItemPhoto({
  item,
  className = 'h-44 w-full',
  photoIndex = 0,
}: ItemPhotoProps) {
  const isPrivateIdCard =
    item.category === 'ID Cards' &&
    (item.is_photo_redacted || item.photos.length === 0)

  if (isPrivateIdCard) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-violet-50 to-slate-100 p-4 text-center ${className}`}
        role="img"
        aria-label={`Protected ID card preview for ${item.title}`}
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 shadow-xs">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-800">
            ID Photo Protected
          </p>
          <p className="mt-0.5 text-[11px] text-slate-600">
            Visible only to the owner &amp; verified claimant
          </p>
        </div>
      </div>
    )
  }

  const src =
    item.photos[photoIndex] ?? createCategoryIllustration(item.category, item.title)

  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-slate-100 text-slate-400 ${className}`}
      >
        <Package className="h-8 w-8" aria-hidden="true" />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={item.title}
      loading="lazy"
      className={`object-cover ${className}`}
    />
  )
}
