import { isDemoMode, isMissingConfigError, supabase } from '../supabase'
import { DemoCampusFindApi } from './demoApi'
import { SupabaseCampusFindApi } from './supabaseApi'
import type { CampusFindApi } from './types'

export { isDemoMode, isMissingConfigError }

export const showDemoLogins =
  (import.meta.env.VITE_SHOW_DEMO_LOGINS as string | undefined) !== 'false' &&
  (isDemoMode || import.meta.env.VITE_SHOW_DEMO_LOGINS === 'true')

function createUnconfiguredApi(): CampusFindApi {
  const err = () =>
    new Error(
      'Supabase environment variables are missing. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    )
  return {
    mode: 'supabase',
    getCurrentUser: async () => null,
    signIn: async () => {
      throw err()
    },
    signUp: async () => {
      throw err()
    },
    signInDemo: async () => {
      throw err()
    },
    signOut: async () => {},
    onAuthStateChange: () => () => {},
    listItems: async () => {
      throw err()
    },
    getItem: async () => {
      throw err()
    },
    createItem: async () => {
      throw err()
    },
    updateItem: async () => {
      throw err()
    },
    deleteItem: async () => {
      throw err()
    },
    cleanupReturnedItem: async () => {
      throw err()
    },
    reopenItem: async () => {
      throw err()
    },
    closeItem: async () => {
      throw err()
    },
    listClaimsForItem: async () => [],
    listMyClaims: async () => [],
    listClaimsToReview: async () => [],
    submitClaim: async () => {
      throw err()
    },
    decideClaim: async () => {
      throw err()
    },
    withdrawClaim: async () => {
      throw err()
    },
    confirmHandover: async () => {
      throw err()
    },
    listNotifications: async () => [],
    markNotificationRead: async () => {},
    markAllNotificationsRead: async () => {},
    subscribeNotifications: () => () => {},
    listMatchesForItem: async () => [],
    listDeskItems: async () => [],
    markReceivedAtDesk: async () => {
      throw err()
    },
    getStats: async () => ({
      itemsReunited: 0,
      activeReports: 0,
      avgReturnHours: 14,
      topHotspots: [],
    }),
  }
}

export const api: CampusFindApi = supabase
  ? new SupabaseCampusFindApi(supabase)
  : isDemoMode
    ? new DemoCampusFindApi()
    : createUnconfiguredApi()

export type { CampusFindApi, DemoAccountKey } from './types'
