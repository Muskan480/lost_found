import {
  ArrowRight,
  CheckCircle2,
  FilePlus2,
  KeyRound,
  Search,
  ShieldCheck,
} from 'lucide-react'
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
    <div className="space-y-6">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-xl border border-slate-700/60 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 p-5 text-slate-50 sm:p-7">
        <div className="relative z-10 max-w-2xl space-y-3.5">
          <div className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-200">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            Verified {APP_CONFIG.collegeName} Community
          </div>

          <h1 className="text-xl font-semibold tracking-tight text-white sm:text-3xl">
            Lost it? Found it? Get it back, safely.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Search campus reports, prove ownership with a private verification
            question, and hand over safely via Security Desk or verified contact.
          </p>

          <form
            onSubmit={handleSearch}
            className="flex flex-col gap-2 pt-0.5 sm:flex-row"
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
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              Search
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
            <Link
              to="/report"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-900 transition hover:bg-white sm:text-sm"
            >
              <FilePlus2 className="h-4 w-4 text-blue-700" aria-hidden="true" />
              Report Lost or Found
            </Link>
            <Link
              to="/browse"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/15 sm:text-sm"
            >
              Browse all reports
            </Link>
          </div>
        </div>
      </section>

      {!user && <DemoLoginButtons />}

      <ImpactStrip />

      {/* 3-step explainer */}
      <section aria-labelledby="how-it-works-heading" className="space-y-2.5">
        <h2
          id="how-it-works-heading"
          className="text-base font-semibold text-slate-900"
        >
          How verification keeps you safe
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200/90 bg-slate-50/90 p-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100/80 text-blue-700">
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">
                1. Report with a secret check
              </h3>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Post public basics and keep identifying marks and your expected
              answer private.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-slate-50/90 p-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-100/80 text-violet-700">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">
                2. Private claim review
              </h3>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Claimants answer privately. Contact details stay hidden until you
              approve.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-slate-50/90 p-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100/80 text-emerald-700">
                <KeyRound className="h-4 w-4" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">
                3. Verified 6-digit handover
              </h3>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Meet directly or pick up at {APP_CONFIG.securityPickupPoint.name}{' '}
              using a one-time code.
            </p>
          </div>
        </div>
      </section>

      {/* Recent Reports */}
      <section aria-labelledby="recent-reports-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2
              id="recent-reports-heading"
              className="text-base font-semibold text-slate-900 sm:text-lg"
            >
              Recent campus reports
            </h2>
            <p className="text-xs text-slate-500">
              Live listings across {APP_CONFIG.campusLocations.length} campus
              locations
            </p>
          </div>
          <Link
            to="/browse"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 sm:text-sm"
          >
            View all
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
