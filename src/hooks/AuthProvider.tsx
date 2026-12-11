import { useEffect, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api, type DemoAccountKey } from '../lib/api'
import type { AuthCredentials, Profile } from '../types'
import { AuthContext } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const queryClient = useQueryClient()

  useEffect(() => {
    let mounted = true
    void api
      .getCurrentUser()
      .then((profile) => {
        if (mounted) {
          setUser(profile)
          setLoading(false)
        }
      })
      .catch(() => {
        if (mounted) setLoading(false)
      })

    const unsubscribe = api.onAuthStateChange((nextUser) => {
      setUser(nextUser)
      void queryClient.invalidateQueries()
    })

    return () => {
      mounted = false
      unsubscribe()
    }
  }, [queryClient])

  const signIn = async (email: string, password: string): Promise<Profile> => {
    const profile = await api.signIn(email, password)
    setUser(profile)
    await queryClient.invalidateQueries()
    toast.success(`Welcome back, ${profile.full_name.split(' ')[0]}!`)
    return profile
  }

  const signUp = async (credentials: AuthCredentials): Promise<Profile> => {
    const profile = await api.signUp(credentials)
    setUser(profile)
    await queryClient.invalidateQueries()
    toast.success('Account created! Welcome to CampusFind.')
    return profile
  }

  const signInDemo = async (accountKey: DemoAccountKey): Promise<Profile> => {
    const profile = await api.signInDemo(accountKey)
    setUser(profile)
    await queryClient.invalidateQueries()
    toast.success(`Signed in as ${profile.full_name}`)
    return profile
  }

  const signOut = async (): Promise<void> => {
    await api.signOut()
    setUser(null)
    await queryClient.invalidateQueries()
    toast.success('Signed out.')
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, signIn, signUp, signInDemo, signOut }}
    >
      {children}
    </AuthContext.Provider>
  )
}
