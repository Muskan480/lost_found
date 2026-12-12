import { Filter, Plus, Search, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ItemCard } from '../components/ItemCard'
import { ItemCardSkeleton } from '../components/ItemCardSkeleton'
import {
  APP_CONFIG,
  STATUS_META,
  type CampusLocation,
  type ItemCategory,
} from '../config'
import { useItems } from '../hooks/useCampusQueries'
import type { ItemFilters, ItemStatus, ItemType } from '../types'

export function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [showFilters, setShowFilters] = useState(false)

  const filters: ItemFilters = {
    q: searchParams.get('q') ?? '',
    type: (searchParams.get('type') as ItemType | 'all' | null) ?? 'all',
    category:
      (searchParams.get('category') as ItemCategory | 'all' | null) ?? 'all',
    location:
      (searchParams.get('location') as CampusLocation | 'all' | null) ?? 'all',
    status: (searchParams.get('status') as ItemStatus | 'all' | null) ?? 'all',
    dateFrom: searchParams.get('dateFrom') ?? '',
    dateTo: searchParams.get('dateTo') ?? '',
  }

  const { data: items = [], isLoading } = useItems(filters)

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams)
    if (!value || value === 'all') {
      next.delete(key)
    } else {
      next.set(key, value)
    }
    setSearchParams(next, { replace: true })
  }

  const clearAll = () => {
    setSearchParams({}, { replace: true })
  }

  const activeFilterCount = [
    filters.category && filters.category !== 'all',
    filters.location && filters.location !== 'all',
    filters.status && filters.status !== 'all',
    Boolean(filters.dateFrom),
    Boolean(filters.dateTo),
  ].filter(Boolean).length

  const typePillClass = (val: 'all' | ItemType) =>
    `rounded-lg px-3 py-1.5 text-xs font-medium transition ${
      (filters.type ?? 'all') === val
        ? 'bg-slate-900 text-white'
        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
    }`

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">
            Browse Lost &amp; Found
          </h1>
          <p className="text-xs text-slate-500 sm:text-sm">
            Search active reports across {APP_CONFIG.collegeName}
          </p>
        </div>

        <Link
          to="/report"
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-blue-800 sm:text-sm"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Report item
        </Link>
      </div>

      {/* Compact Search + Quick Type Pills + Collapsible Filters */}
      <div className="space-y-2.5 rounded-xl border border-slate-200/90 bg-slate-50/90 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filters.q ?? ''}
              onChange={(e) => updateParam('q', e.target.value)}
              placeholder="Search item, category, or location..."
              aria-label="Search reports"
              className="w-full rounded-lg border border-slate-300/90 bg-white py-1.5 pr-3.5 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5" role="group" aria-label="Filter by type">
            <button
              type="button"
              onClick={() => updateParam('type', 'all')}
              className={typePillClass('all')}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => updateParam('type', 'lost')}
              className={typePillClass('lost')}
            >
              Lost
            </button>
            <button
              type="button"
              onClick={() => updateParam('type', 'found')}
              className={typePillClass('found')}
            >
              Found
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            aria-expanded={showFilters}
          >
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            Filters
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-blue-700 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {showFilters && (
          <div className="grid gap-2.5 border-t border-slate-200/80 pt-3 sm:grid-cols-2 md:grid-cols-5">
            <div>
              <label
                htmlFor="filter-category"
                className="mb-1 block text-[11px] font-medium text-slate-600"
              >
                Category
              </label>
              <select
                id="filter-category"
                value={filters.category ?? 'all'}
                onChange={(e) => updateParam('category', e.target.value)}
                className="w-full rounded-lg border border-slate-300/90 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none sm:text-sm"
              >
                <option value="all">All categories</option>
                {APP_CONFIG.categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-location"
                className="mb-1 block text-[11px] font-medium text-slate-600"
              >
                Location
              </label>
              <select
                id="filter-location"
                value={filters.location ?? 'all'}
                onChange={(e) => updateParam('location', e.target.value)}
                className="w-full rounded-lg border border-slate-300/90 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none sm:text-sm"
              >
                <option value="all">All locations</option>
                {APP_CONFIG.campusLocations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-status"
                className="mb-1 block text-[11px] font-medium text-slate-600"
              >
                Status
              </label>
              <select
                id="filter-status"
                value={filters.status ?? 'all'}
                onChange={(e) => updateParam('status', e.target.value)}
                className="w-full rounded-lg border border-slate-300/90 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none sm:text-sm"
              >
                <option value="all">All statuses</option>
                {(Object.keys(STATUS_META) as ItemStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {STATUS_META[st].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-from"
                className="mb-1 block text-[11px] font-medium text-slate-600"
              >
                From date
              </label>
              <input
                id="filter-from"
                type="date"
                value={filters.dateFrom ?? ''}
                onChange={(e) => updateParam('dateFrom', e.target.value)}
                className="w-full rounded-lg border border-slate-300/90 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="filter-to"
                className="mb-1 block text-[11px] font-medium text-slate-600"
              >
                To date
              </label>
              <input
                id="filter-to"
                type="date"
                value={filters.dateTo ?? ''}
                onChange={(e) => updateParam('dateTo', e.target.value)}
                className="w-full rounded-lg border border-slate-300/90 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none sm:text-sm"
              />
            </div>
          </div>
        )}

        {(activeFilterCount > 0 ||
          Boolean(filters.q) ||
          (filters.type && filters.type !== 'all')) && (
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* Results Grid */}
      {isLoading ? (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <ItemCardSkeleton key={idx} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/80 p-8 text-center">
          <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-200/80 text-slate-500">
            <Search className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-sm font-semibold text-slate-900">
            No matching items found
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-600 sm:text-sm">
            Try clearing some filters, or submit a report so others on campus can
            help spot it.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={clearAll}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 sm:text-sm"
            >
              Clear filters
            </button>
            <Link
              to="/report"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800 sm:text-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Report an item
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}
