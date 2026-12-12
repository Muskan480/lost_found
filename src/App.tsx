import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AlertTriangle } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AppShell } from './components/AppShell'
import { ErrorBoundary } from './components/ErrorBoundary'
import { AuthProvider } from './hooks/AuthProvider'
import { isMissingConfigError } from './lib/api'

const HomePage = lazy(() =>
  import('./pages/HomePage').then((m) => ({ default: m.HomePage })),
)
const BrowsePage = lazy(() =>
  import('./pages/BrowsePage').then((m) => ({ default: m.BrowsePage })),
)
const ItemDetailPage = lazy(() =>
  import('./pages/ItemDetailPage').then((m) => ({ default: m.ItemDetailPage })),
)
const ReportPage = lazy(() =>
  import('./pages/ReportPage').then((m) => ({ default: m.ReportPage })),
)
const AlertsPage = lazy(() =>
  import('./pages/AlertsPage').then((m) => ({ default: m.AlertsPage })),
)
const MePage = lazy(() =>
  import('./pages/MePage').then((m) => ({ default: m.MePage })),
)
const SecurityDeskPage = lazy(() =>
  import('./pages/SecurityDeskPage').then((m) => ({
    default: m.SecurityDeskPage,
  })),
)
const AuthPage = lazy(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })),
)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      refetchOnWindowFocus: true,
      retry: false,
    },
  },
})

function ItemAliasRedirect() {
  const { id } = useParams()
  return <Navigate to={id ? `/items/${id}` : '/browse'} replace />
}

function MissingSupabaseConfigScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#eef2f6] p-4">
      <div className="w-full max-w-lg rounded-2xl border border-rose-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="text-lg font-bold text-slate-900">
              Supabase Configuration Required
            </h1>
            <p className="text-sm text-slate-600">
              CampusFind cannot connect to the shared campus database because
              required environment variables are missing in this production
              deployment.
            </p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              <p className="font-semibold text-slate-900">
                Add these Environment Variables in Vercel (Project Settings &rarr;
                Environment Variables), then redeploy:
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 font-mono">
                <li>VITE_SUPABASE_URL</li>
                <li>VITE_SUPABASE_ANON_KEY</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function PageFallback() {
  return (
    <div className="space-y-4 py-6" role="status" aria-label="Loading page">
      <div className="h-8 w-48 animate-pulse rounded-xl bg-slate-200" />
      <div className="h-44 animate-pulse rounded-2xl bg-slate-200/70" />
    </div>
  )
}

export function App() {
  if (isMissingConfigError) {
    return <MissingSupabaseConfigScreen />
  }

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route element={<AppShell />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/browse" element={<BrowsePage />} />
                  <Route path="/items/:id" element={<ItemDetailPage />} />
                  <Route path="/item/:id" element={<ItemAliasRedirect />} />
                  <Route path="/report" element={<ReportPage />} />
                  <Route path="/alerts" element={<AlertsPage />} />
                  <Route path="/me" element={<MePage />} />
                  <Route path="/security" element={<SecurityDeskPage />} />
                  <Route path="/auth" element={<AuthPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
          <Toaster position="top-center" richColors closeButton />
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}

export default App
