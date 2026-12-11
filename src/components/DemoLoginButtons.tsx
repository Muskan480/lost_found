import { Shield, User } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { DEMO_ACCOUNTS } from '../config'
import { useAuth } from '../hooks/useAuth'
import { showDemoLogins, type DemoAccountKey } from '../lib/api'

interface DemoLoginButtonsProps {
  onSuccess?: () => void
  compact?: boolean
}

export function DemoLoginButtons({
  onSuccess,
  compact = false,
}: DemoLoginButtonsProps) {
  const { signInDemo, user } = useAuth()
  const [pendingKey, setPendingKey] = useState<DemoAccountKey | null>(null)

  if (!showDemoLogins) return null

  const handleLogin = async (key: DemoAccountKey) => {
    try {
      setPendingKey(key)
      await signInDemo(key)
      onSuccess?.()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Demo sign-in failed.')
    } finally {
      setPendingKey(null)
    }
  }

  return (
    <div className="rounded-xl border border-slate-300/70 bg-slate-200/50 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          Demo Account Switcher
        </p>
        <span className="rounded-md bg-slate-300/60 px-2 py-0.5 text-[10px] font-medium text-slate-700">
          One-click login
        </span>
      </div>
      <div className={compact ? 'grid grid-cols-3 gap-2' : 'grid gap-2 sm:grid-cols-3'}>
        {DEMO_ACCOUNTS.map((acct) => {
          const isCurrent = user?.email.toLowerCase() === acct.email.toLowerCase()
          const isLoading = pendingKey === acct.key
          return (
            <button
              key={acct.key}
              type="button"
              disabled={Boolean(pendingKey)}
              onClick={() => void handleLogin(acct.key)}
              className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                isCurrent
                  ? 'border-blue-700 bg-white ring-1 ring-blue-700/30'
                  : 'border-slate-200 bg-slate-50/90 hover:border-slate-300 hover:bg-white'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-900">
                {acct.role === 'security' ? (
                  <Shield className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                ) : (
                  <User className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                )}
                {isLoading ? 'Signing in...' : acct.label}
              </span>
              {!compact && (
                <span className="mt-0.5 text-[11px] leading-tight text-slate-500">
                  {acct.hint}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
