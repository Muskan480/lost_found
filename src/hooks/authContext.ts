import { createContext } from 'react'
import type { DemoAccountKey } from '../lib/api'
import type { AuthCredentials, Profile } from '../types'

export interface AuthContextValue {
  user: Profile | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<Profile>
  signUp: (credentials: AuthCredentials) => Promise<Profile>
  signInDemo: (accountKey: DemoAccountKey) => Promise<Profile>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
