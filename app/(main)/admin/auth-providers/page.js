'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useRouter } from 'next/navigation'
import { useToast } from '@/hooks/useToast'
import { isAdmin } from '@/lib/admin'
import Link from 'next/link'

const PROVIDER_CONFIG = {
  google: {
    name: 'Google',
    icon: (
      <svg className="w-6 h-6" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
      </svg>
    ),
    description: 'Allow users to sign in with their Google account'
  },
  twitter: {
    name: 'X (Twitter)',
    icon: (
      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
      </svg>
    ),
    description: 'Allow users to sign in with their X (Twitter) account'
  }
}

export default function AuthProvidersPage() {
  const { user } = useAuth()
  const router = useRouter()
  const { showSuccess, showError } = useToast()

  const [providers, setProviders] = useState({ google: true, twitter: false })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [hasChanges, setHasChanges] = useState(false)
  const [originalProviders, setOriginalProviders] = useState({ google: true, twitter: false })

  const fetchProviders = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/auth-providers')
      if (response.ok) {
        const data = await response.json()
        const providerConfig = data.providers || { google: true, twitter: false }
        setProviders(providerConfig)
        setOriginalProviders(providerConfig)
      }
    } catch (error) {
      showError('Failed to load auth providers')
    } finally {
      setLoading(false)
    }
  }, [showError])

  useEffect(() => {
    if (!user) {
      router.push('/auth/login')
      return
    }

    if (!isAdmin(user.email)) {
      router.push('/dashboard')
      return
    }

    fetchProviders()
  }, [user, router, fetchProviders])

  // Track changes
  useEffect(() => {
    const changed = JSON.stringify(providers) !== JSON.stringify(originalProviders)
    setHasChanges(changed)
  }, [providers, originalProviders])

  const handleToggle = (provider) => {
    const newProviders = { ...providers, [provider]: !providers[provider] }

    // Check if at least one provider would be enabled
    const enabledCount = Object.values(newProviders).filter(Boolean).length
    if (enabledCount === 0) {
      showError('At least one provider must be enabled')
      return
    }

    setProviders(newProviders)
  }

  const handleSave = async () => {
    // Validate at least one provider is enabled
    const enabledCount = Object.values(providers).filter(Boolean).length
    if (enabledCount === 0) {
      showError('At least one provider must be enabled')
      return
    }

    setSaving(true)
    try {
      const response = await fetch('/api/admin/auth-providers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providers })
      })

      const data = await response.json()

      if (response.ok && data.success) {
        showSuccess('Auth providers updated successfully')
        setOriginalProviders(providers)
        setHasChanges(false)
      } else {
        showError(data.error || 'Failed to save auth providers')
      }
    } catch (error) {
      showError('Failed to save auth providers')
    } finally {
      setSaving(false)
    }
  }

  if (!user || !isAdmin(user.email)) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
          <p className="text-gray-700 dark:text-gray-300 mb-4">
            You don&apos;t have permission to access this page.
          </p>
          <Link
            href="/dashboard"
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-amber-500"></div>
      </div>
    )
  }

  const enabledCount = Object.values(providers).filter(Boolean).length

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Auth Providers</h1>
              <p className="text-gray-700 dark:text-gray-300 mt-2">
                Enable or disable authentication methods for users
              </p>
            </div>
            <Link
              href="/admin"
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
            >
              ← Back to Admin
            </Link>
          </div>

          {/* Stats */}
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 mb-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-700 dark:text-gray-300">Active Providers</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{enabledCount} of {Object.keys(PROVIDER_CONFIG).length}</p>
              </div>
              {enabledCount === 1 && (
                <div className="bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200 px-3 py-1 rounded-full text-sm">
                  Minimum 1 required
                </div>
              )}
            </div>
          </div>

          {/* Provider List */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Authentication Methods</h2>
              <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">
                Toggle which sign-in options appear on login and signup pages
              </p>
            </div>

            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {Object.entries(PROVIDER_CONFIG).map(([key, config]) => (
                <div key={key} className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                      {config.icon}
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900 dark:text-white">{config.name}</h3>
                      <p className="text-sm text-gray-700 dark:text-gray-300">{config.description}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleToggle(key)}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 ${
                      providers[key] ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'
                    }`}
                    role="switch"
                    aria-checked={providers[key]}
                    aria-label={`Toggle ${config.name}`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        providers[key] ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Info Box */}
          <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <div className="flex">
              <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="text-sm text-blue-800 dark:text-blue-200">
                <p className="font-medium mb-1">Note about X (Twitter) authentication</p>
                <p>
                  X authentication requires additional configuration in Supabase. Ensure the OAuth credentials
                  are properly set up before enabling this provider.
                </p>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="mt-6 flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving || !hasChanges}
              className="px-6 py-3 bg-amber-700 text-white rounded-md hover:bg-amber-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {saving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
