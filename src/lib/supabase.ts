import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const rawKey = (
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)
)?.trim()

export const supabaseUrl = rawUrl || ''
export const supabaseAnonKey = rawKey || ''

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

// Demo mode MUST only activate in local development/test when Supabase env vars are missing.
export const isDemoMode = !isSupabaseConfigured && import.meta.env.DEV
export const isMissingConfigError = !isSupabaseConfigured && !import.meta.env.DEV

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null
