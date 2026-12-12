import { zodResolver } from '@hookform/resolvers/zod'
import { Lock, Mail, ShieldCheck, User } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { DemoLoginButtons } from '../components/DemoLoginButtons'
import { APP_CONFIG, isAllowedCollegeEmail } from '../config'
import { useAuth } from '../hooks/useAuth'
import { EmailConfirmationRequiredError } from '../lib/api/types'

const domainListText = APP_CONFIG.allowedEmailDomains
  .map((d) => `@${d}`)
  .join(', ')

const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Enter a valid email address.')
    .refine(
      isAllowedCollegeEmail,
      `Only verified campus emails (${domainListText}) are allowed.`,
    ),
  password: z.string().min(4, 'Password must be at least 4 characters.'),
})

const signUpSchema = signInSchema.extend({
  full_name: z.string().trim().min(2, 'Enter your full name.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
})

type SignInValues = z.infer<typeof signInSchema>
type SignUpValues = z.infer<typeof signUpSchema>

export function AuthPage() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { signIn, signUp } = useAuth()
  const redirectTo = searchParams.get('redirect') || '/me'

  const signInForm = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  })

  const signUpForm = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { full_name: '', email: '', password: '' },
  })

  const handleSignIn = async (values: SignInValues) => {
    try {
      await signIn(values.email, values.password)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to sign in.')
    }
  }

  const handleSignUp = async (values: SignUpValues) => {
    try {
      await signUp(values)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      if (err instanceof EmailConfirmationRequiredError) {
        toast.success(err.message)
        signInForm.setValue('email', values.email)
        setMode('signin')
        return
      }
      toast.error(err instanceof Error ? err.message : 'Unable to create account.')
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-4 py-1">
      <div className="rounded-xl border border-slate-200/90 bg-slate-50/90 p-5 sm:p-6">
        <div className="mb-4 flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100/80 text-blue-700">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-slate-900">
              {mode === 'signin'
                ? `Sign in to ${APP_CONFIG.appName}`
                : `Create your ${APP_CONFIG.collegeName} account`}
            </h1>
            <p className="mt-0.5 text-xs text-slate-600">
              Requires a verified {domainListText} email address.
            </p>
          </div>
        </div>

        <div
          className="mb-4 grid grid-cols-2 rounded-lg bg-slate-200/70 p-1"
          role="tablist"
          aria-label="Authentication mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signin'}
            onClick={() => setMode('signin')}
            className={`rounded-md py-1.5 text-xs font-semibold transition sm:text-sm ${
              mode === 'signin'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            onClick={() => setMode('signup')}
            className={`rounded-md py-1.5 text-xs font-semibold transition sm:text-sm ${
              mode === 'signup'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sign up
          </button>
        </div>

        {mode === 'signin' ? (
          <form
            onSubmit={signInForm.handleSubmit(handleSignIn)}
            className="space-y-3.5"
            noValidate
          >
            <div>
              <label
                htmlFor="signin-email"
                className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
              >
                College Email
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="signin-email"
                  type="email"
                  autoComplete="email"
                  placeholder={`name@${APP_CONFIG.allowedEmailDomains[0]}`}
                  {...signInForm.register('email')}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
                />
              </div>
              {signInForm.formState.errors.email && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {signInForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="signin-password"
                className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="signin-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  {...signInForm.register('password')}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
                />
              </div>
              {signInForm.formState.errors.password && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {signInForm.formState.errors.password.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={signInForm.formState.isSubmitting}
              className="w-full rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              {signInForm.formState.isSubmitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        ) : (
          <form
            onSubmit={signUpForm.handleSubmit(handleSignUp)}
            className="space-y-3.5"
            noValidate
          >
            <div>
              <label
                htmlFor="signup-name"
                className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
              >
                Full Name
              </label>
              <div className="relative">
                <User
                  className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. Riya Patel"
                  {...signUpForm.register('full_name')}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
                />
              </div>
              {signUpForm.formState.errors.full_name && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {signUpForm.formState.errors.full_name.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="signup-email"
                className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
              >
                College Email
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  placeholder={`name@${APP_CONFIG.allowedEmailDomains[0]}`}
                  {...signUpForm.register('email')}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
                />
              </div>
              {signUpForm.formState.errors.email && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {signUpForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="signup-password"
                className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="signup-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="At least 6 characters"
                  {...signUpForm.register('password')}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
                />
              </div>
              {signUpForm.formState.errors.password && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {signUpForm.formState.errors.password.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={signUpForm.formState.isSubmitting}
              className="w-full rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              {signUpForm.formState.isSubmitting
                ? 'Creating account...'
                : 'Create verified account'}
            </button>
          </form>
        )}
      </div>

      <DemoLoginButtons
        onSuccess={() => navigate(redirectTo, { replace: true })}
      />
    </div>
  )
}
