'use client'

import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { devError } from '@/lib/utils'

const AuthContext = createContext({})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [supabase, setSupabase] = useState(null)
  const supabaseRef = useRef(null)

  // Shared profile fetching function - extracted to avoid duplication
  const fetchProfileData = useCallback(async (client, userId) => {
    if (!client || !userId) return null

    try {
      const { data, error } = await client
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (error && error.code !== 'PGRST116') {
        devError('Error fetching profile:', error)
        return null
      }

      return data
    } catch (error) {
      devError('Error fetching profile:', error)
      return null
    }
  }, [])

  useEffect(() => {
    // Initialize Supabase client using our custom createClient
    // which has cookie write protection to prevent insecure cookie overwrites
    const client = createClient()
    supabaseRef.current = client
    setSupabase(client)

    // Check if user is logged in
    const checkUser = async () => {
      try {
        // First check if there's a session
        const { data: { session }, error: sessionError } = await client.auth.getSession()

        if (sessionError) {
          devError('Session error:', sessionError)
          setUser(null)
          setProfile(null)
          setLoading(false)
          return
        }

        if (session?.user) {
          setUser(session.user)
          // Fetch profile data for the user in background (don't block loading)
          fetchProfileData(client, session.user.id).then(setProfile)
        } else {
          setUser(null)
          setProfile(null)
        }
      } catch (error) {
        devError('Error checking user:', error)
        setUser(null)
        setProfile(null)
      } finally {
        setLoading(false)
      }
    }

    checkUser()

    // Listen for auth changes
    const { data: { subscription } } = client.auth.onAuthStateChange(async (event, session) => {
      if (process.env.NODE_ENV === 'development') {
        console.log('Auth state change:', event, session?.user?.id)
      }

      if (session?.user) {
        setUser(session.user)
        // Fetch profile data for the user in background
        fetchProfileData(client, session.user.id).then(setProfile)
      } else {
        setUser(null)
        setProfile(null)
      }
    })

    return () => {
      subscription?.unsubscribe()
    }
  }, [fetchProfileData])

  // Function to refresh profile data (can be called by components)
  const refreshProfile = useCallback(async () => {
    if (user?.id && supabaseRef.current) {
      const data = await fetchProfileData(supabaseRef.current, user.id)
      if (data) {
        setProfile(data)
      }
    }
  }, [user?.id, fetchProfileData])

  const value = {
    user,
    profile,
    loading,
    supabase,
    refreshProfile,
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="w-12 h-12 border-4 border-amber-200 dark:border-amber-800 rounded-full animate-spin border-t-amber-600 dark:border-t-amber-400 mx-auto"></div>
          </div>
          <p className="text-gray-700 dark:text-gray-300 mt-4">Initializing...</p>
        </div>
      </div>
    )
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
