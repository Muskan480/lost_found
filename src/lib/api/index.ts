import { DemoCampusFindApi } from './demoApi'
import { SupabaseCampusFindApi } from './supabaseApi'
import type { CampusFindApi } from './types'

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const supabaseKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
)?.trim()

export const isDemoMode = !supabaseUrl || !supabaseKey

export const showDemoLogins =
  (import.meta.env.VITE_SHOW_DEMO_LOGINS as string | undefined) !== 'false'

export const api: CampusFindApi =
  supabaseUrl && supabaseKey
    ? new SupabaseCampusFindApi(supabaseUrl, supabaseKey)
    : new DemoCampusFindApi()

export type { CampusFindApi, DemoAccountKey } from './types'
