import { useQueryClient } from '@tanstack/react-query'
import {
  Bell,
  Compass,
  Home,
  Plus,
  Search,
  ShieldCheck,
  User,
} from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { APP_CONFIG } from '../config'
import { useAuth } from '../hooks/useAuth'
import { useClaimsToReview, useNotifications } from '../hooks/useCampusQueries'
import { api, isDemoMode } from '../lib/api'

export function AppShell() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { data: notifications = [] } = useNotifications(user?.id ?? null)
  const { data: claimsToReview = [] } = useClaimsToReview(user?.id ?? null)
  const unreadCount = notifications.filter((n) => !n.read).length
  const reviewCount = claimsToReview.length

  useEffect(() => {
    const unsubscribe = api.subscribeNotifications(() => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
      void queryClient.invalidateQueries({ queryKey: ['claimsToReview'] })
      void queryClient.invalidateQueries({ queryKey: ['items'] })
      void queryClient.invalidateQueries({ queryKey: ['item'] })
      void queryClient.invalidateQueries({ queryKey: ['itemClaims'] })
      void queryClient.invalidateQueries({ queryKey: ['matches'] })
      void queryClient.invalidateQueries({ queryKey: ['myClaims'] })
      void queryClient.invalidateQueries({ queryKey: ['deskItems'] })
      void queryClient.invalidateQueries({ queryKey: ['campusStats'] })
    })
    return unsubscribe
  }, [queryClient])

  const desktopLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
      isActive
        ? 'bg-slate-200/70 text-slate-900'
        : 'text-slate-600 hover:bg-slate-200/45 hover:text-slate-900'
    }`

  const mobileTabClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition focus-visible:outline-2 focus-visible:outline-blue-700 ${
      isActive ? 'text-blue-700' : 'text-slate-500 hover:text-slate-800'
    }`

  return (
    <div className="min-h-screen bg-[#eef2f6] pb-16 md:pb-8">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-blue-700 focus:px-3.5 py-1.5 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to content
      </a>

      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-slate-50/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              className="flex items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-white">
                <Compass className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="flex flex-col">
                <span className="text-[15px] font-semibold tracking-tight text-slate-900 leading-none">
                  {APP_CONFIG.appName}
                </span>
                <span className="mt-0.5 text-[11px] text-slate-500 leading-none">
                  {APP_CONFIG.collegeName}
                </span>
              </span>
            </Link>

            {isDemoMode && (
              <span
                className="inline-flex items-center rounded-md border border-amber-300/70 bg-amber-50/80 px-2 py-0.5 text-[11px] font-medium text-amber-800"
                title="Running with local pre-seeded demo data"
              >
                Demo data
              </span>
            )}
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            <NavLink to="/" end className={desktopLinkClass}>
              <Home className="h-4 w-4" aria-hidden="true" />
              Home
            </NavLink>
            <NavLink to="/browse" className={desktopLinkClass}>
              <Search className="h-4 w-4" aria-hidden="true" />
              Browse
            </NavLink>
            <NavLink
              to="/report"
              className="mx-1 inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Report Item
            </NavLink>
            <NavLink to="/alerts" className={desktopLinkClass}>
              <span className="relative inline-flex">
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-semibold text-white">
                    {unreadCount}
                  </span>
                )}
              </span>
              Alerts
            </NavLink>
            {user?.role === 'security' && (
              <NavLink to="/security" className={desktopLinkClass}>
                <ShieldCheck
                  className="h-4 w-4 text-emerald-700"
                  aria-hidden="true"
                />
                Security Desk
              </NavLink>
            )}
            <NavLink to="/me" className={desktopLinkClass}>
              {user?.role === 'security' ? (
                <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              ) : (
                <User className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{user ? user.full_name.split(' ')[0] : 'Sign in'}</span>
              {reviewCount > 0 && (
                <span className="rounded-full bg-blue-700 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {reviewCount}
                </span>
              )}
            </NavLink>
          </nav>

          {/* Mobile quick status */}
          <div className="flex items-center gap-1.5 md:hidden">
            {user?.role === 'security' && (
              <Link
                to="/security"
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-300/70 bg-emerald-50/80 px-2 py-1 text-xs font-medium text-emerald-800"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Desk
              </Link>
            )}
            <Link
              to="/me"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/80 px-2.5 py-1 text-xs font-medium text-slate-700"
            >
              <User className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
              {user ? user.full_name.split(' ')[0] : 'Sign in'}
            </Link>
          </div>
        </div>
      </header>

      {/* Visible Demo mode banner when running locally without Supabase */}
      {isDemoMode && (
        <div
          role="status"
          className="border-b border-amber-300/80 bg-amber-50 px-4 py-1.5 text-center text-xs font-medium text-amber-900"
        >
          Demo mode: data is stored only on this device.
        </div>
      )}

      {/* Main content */}
      <main id="main-content" className="mx-auto max-w-6xl px-3.5 py-4 sm:px-4 sm:py-5">
        <Outlet />
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-30 border-t border-slate-200/90 bg-slate-50/95 backdrop-blur-md md:hidden"
      >
        <div className="grid h-14 grid-cols-5 items-center px-1">
          <NavLink to="/" end className={mobileTabClass}>
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Home</span>
          </NavLink>
          <NavLink to="/browse" className={mobileTabClass}>
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Browse</span>
          </NavLink>
          <NavLink
            to="/report"
            className="flex flex-col items-center justify-center"
            aria-label="Report lost or found item"
          >
            <span className="flex h-8 w-10 items-center justify-center rounded-lg bg-blue-700 text-white">
              <Plus className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="mt-0.5 text-[10px] font-medium text-blue-800">
              Report
            </span>
          </NavLink>
          <NavLink to="/alerts" className={mobileTabClass}>
            <span className="relative inline-flex">
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-semibold text-white">
                  {unreadCount}
                </span>
              )}
            </span>
            <span>Alerts</span>
          </NavLink>
          <NavLink to="/me" className={mobileTabClass}>
            <span className="relative inline-flex">
              <User className="h-4 w-4" aria-hidden="true" />
              {reviewCount > 0 && (
                <span className="absolute -top-1 -right-1.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-blue-700 px-1 text-[9px] font-semibold text-white">
                  {reviewCount}
                </span>
              )}
            </span>
            <span>Me</span>
          </NavLink>
        </div>
      </nav>
    </div>
  )
}
