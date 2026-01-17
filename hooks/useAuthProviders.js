import { useState, useEffect, useCallback } from 'react'
import { DEFAULT_PROVIDERS } from '@/lib/constants/auth'
import { devError } from '@/lib/utils'

/**
 * Hook to fetch and manage auth provider configuration
 * Used by login and signup pages to determine which OAuth buttons to show
 *
 * @returns {Object} { providers, loading, error, refetch }
 */
export function useAuthProviders() {
  const [providers, setProviders] = useState(DEFAULT_PROVIDERS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchProviders = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/admin/auth-providers')
      if (response.ok) {
        const data = await response.json()
        setProviders(data.providers || DEFAULT_PROVIDERS)
      } else {
        // Keep defaults on non-ok response
        devError('Auth providers API returned non-ok status:', response.status)
      }
    } catch (err) {
      devError('Failed to fetch auth providers:', err)
      setError(err)
      // Keep defaults on error
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchProviders()
  }, [fetchProviders])

  return {
    providers,
    loading,
    error,
    refetch: fetchProviders
  }
}
