import { ArrowRight, Plus, Search, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { DemoLoginButtons } from '../components/DemoLoginButtons'
import { ImpactStrip } from '../components/ImpactStrip'
import { ItemCard } from '../components/ItemCard'
import { ItemCardSkeleton } from '../components/ItemCardSkeleton'
import { APP_CONFIG } from '../config'
import { useAuth } from '../hooks/useAuth'
import { useItems } from '../hooks/useCampusQueries'

export function HomePage() {
  const [searchTerm, setSearchTerm] = useState('')
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data: items = [], isLoading } = useItems()

  const recentItems = items.slice(0, 6)

  const handleSearch = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = searchTerm.trim()
    navigate(trimmed ? `/browse?q=${encodeURIComponent(trimmed)}` : '/browse')
  }

  return (
    <div className="space-y-5">
      {/* Compact Hero */}
      <section className="rounded-xl border border-slate-700/60 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 p-5 text-slate-50 sm:p-6">
        <div className="max-w-2xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              {APP_CONFIG.collegeName}
            </span>
          </div>

          <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
            Lost it? Found it? Get it back, safely.
          </h1>

          <form
            onSubmit={handleSearch}
            className="flex flex-col gap-2 sm:flex-row"
            role="search"
            aria-label="Search lost and found items"
          >
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search headphones, ID card, calculator, Library..."
                aria-label="Search campus lost and found"
                className="w-full rounded-lg border border-slate-700 bg-slate-50 py-2 pr-3.5 pl-9 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-800 sm:flex-none"
              >
                Search
              </button>
              <Link
                to="/report"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-100 px-3.5 py-2 text-sm font-semibold text-slate-900 transition hover:bg-white sm:flex-none"
              >
                <Plus className="h-4 w-4 text-blue-700" aria-hidden="true" />
                Report
              </Link>
            </div>
          </form>

          <p className="text-xs text-slate-300">
            Private verification questions &bull; Contact details hidden until
            approved &bull; {APP_CONFIG.securityPickupPoint.label}
          </p>
        </div>
      </section>

      {!user && <DemoLoginButtons />}

      {/* Impact stats visible ONLY to Security / Admin role */}
      {user?.role === 'security' && <ImpactStrip />}

      {/* Recent Reports */}
      <section aria-labelledby="recent-reports-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="recent-reports-heading"
            className="text-base font-semibold text-slate-900 sm:text-lg"
          >
            Recent campus reports
          </h2>
          <Link
            to="/browse"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 sm:text-sm"
          >
            Browse all
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <ItemCardSkeleton key={idx} />
            ))}
          </div>
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {recentItems.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
