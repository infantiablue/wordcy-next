'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/auth-provider'
import { useToast } from '@/hooks/useToast'
import { validateUsername, USERNAME_MIN_LENGTH, USERNAME_MAX_LENGTH } from '@/lib/constants/username'
import { LoadingSpinner } from '@/components/skeletons/loading-spinner'
import { devError } from '@/lib/utils'
import { trackEvent, GA_EVENTS } from '@/lib/analytics'
import Link from 'next/link'

export default function UsernameOnboardingPage() {
  const { user, profile, supabase, refreshProfile, loading: authLoading } = useAuth()
  const { showSuccess, showError } = useToast()
  const router = useRouter()

  const [username, setUsername] = useState('')
  const [validationState, setValidationState] = useState({
    checking: false,
    available: null,
    error: null,
  })
  const [saving, setSaving] = useState(false)

  const debounceRef = useRef(null)

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('signup') === '1') {
      trackEvent(GA_EVENTS.SIGN_UP, { method: 'oauth' })
      router.replace('/onboarding/username')
    }
  }, [router])

  // Redirect if user already has username
  useEffect(() => {
    if (!authLoading && profile?.username) {
      router.replace('/dashboard')
    }
  }, [authLoading, profile?.username, router])

  // Debounced username availability check
  const checkAvailability = useCallback(async (value) => {
    const validation = validateUsername(value)

    if (!validation.valid) {
      setValidationState({
        checking: false,
        available: false,
        error: validation.error,
      })
      return
    }

    setValidationState({
      checking: true,
      available: null,
      error: null,
    })

    try {
      const response = await fetch('/api/username/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: value }),
      })

      const data = await response.json()

      setValidationState({
        checking: false,
        available: data.available,
        error: data.error,
      })
    } catch (error) {
      devError('Error checking username:', error)
      setValidationState({
        checking: false,
        available: false,
        error: 'Failed to check availability',
      })
    }
  }, [])

  // Handle username input change with debounce
  const handleUsernameChange = (e) => {
    const value = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '')
    setUsername(value)

    // Clear previous debounce
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    // Reset state if empty
    if (!value) {
      setValidationState({
        checking: false,
        available: null,
        error: null,
      })
      return
    }

    // Debounce the API call
    debounceRef.current = setTimeout(() => {
      checkAvailability(value)
    }, 300)
  }

  // Handle form submission using atomic API endpoint
  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!validationState.available || saving) {
      return
    }

    setSaving(true)

    try {
      const response = await fetch('/api/username/set', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      })

      const data = await response.json()

      if (!data.success) {
        if (data.error === 'This username is already taken') {
          showError('This username was just taken. Please choose another.')
          setValidationState({
            checking: false,
            available: false,
            error: 'This username is already taken',
          })
        } else {
          showError(data.error || 'Failed to save username')
        }
        return
      }

      showSuccess('Username set successfully!')
      await refreshProfile()
      router.push('/onboarding/topics')
    } catch (error) {
      devError('Error saving username:', error)
      showError('Failed to save username')
    } finally {
      setSaving(false)
    }
  }

  // Handle skip - still go to topics selection
  const handleSkip = () => {
    router.push('/onboarding/topics')
  }

  // Show loading state while checking auth
  if (authLoading) {
    return <LoadingSpinner message="Loading..." />
  }

  // Show sign in prompt if not logged in
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center max-w-md mx-auto">
          <div className="w-20 h-20 bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-amber-500/25">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Please sign in</h2>
          <p className="text-gray-700 dark:text-gray-300 mb-6">You need to be signed in to set your username.</p>
          <Link
            href="/auth/login"
            className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-xl hover:from-amber-700 hover:to-orange-700 transition-all duration-200 font-medium shadow-lg shadow-amber-500/25"
          >
            Sign In
            <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Link>
        </div>
      </div>
    )
  }

  // If user already has username, show redirect message (useEffect will handle redirect)
  if (profile?.username) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-gray-700 dark:text-gray-300">Redirecting to dashboard...</p>
        </div>
      </div>
    )
  }

  // Determine input border color based on validation state
  const getInputBorderClass = () => {
    if (!username) return 'border-gray-300 dark:border-gray-600'
    if (validationState.checking) return 'border-amber-400 dark:border-amber-600'
    if (validationState.available) return 'border-green-500 dark:border-green-500'
    return 'border-red-500 dark:border-red-500'
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-500/25">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Choose your username
            </h1>
            <p className="text-gray-700 dark:text-gray-300">
              This will be your unique public profile URL
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Username
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={username}
                  onChange={handleUsernameChange}
                  placeholder="yourname"
                  maxLength={USERNAME_MAX_LENGTH}
                  autoFocus
                  className={`w-full px-4 py-3 rounded-lg border ${getInputBorderClass()}
                           bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                           focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent
                           transition-colors`}
                />

                {/* Status indicator */}
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  {validationState.checking && (
                    <div className="w-5 h-5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                  )}
                  {!validationState.checking && username && validationState.available && (
                    <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                  {!validationState.checking && username && validationState.available === false && (
                    <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  )}
                </div>
              </div>

              {/* Validation message */}
              {validationState.error && (
                <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                  {validationState.error}
                </p>
              )}
              {validationState.available && (
                <p className="mt-2 text-sm text-green-600 dark:text-green-400">
                  Username is available!
                </p>
              )}

              {/* Character count */}
              <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">
                {username.length}/{USERNAME_MAX_LENGTH} characters (minimum {USERNAME_MIN_LENGTH})
              </p>
            </div>

            {/* URL Preview */}
            {username && (
              <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <p className="text-sm text-gray-700 dark:text-gray-300 mb-1">
                  Your public profile URL:
                </p>
                <p className="text-sm font-mono text-amber-700 dark:text-amber-300 break-all">
                  wordcy.com/u/{username || 'yourname'}
                </p>
              </div>
            )}

            {/* Note */}
            <div className="mb-6 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
              <p className="text-sm text-amber-800 dark:text-amber-200">
                <strong>Note:</strong> Username can only be set once and cannot be changed later.
              </p>
            </div>

            {/* Buttons */}
            <div className="space-y-3">
              <button
                type="submit"
                disabled={!validationState.available || saving}
                className="w-full px-6 py-3 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-lg
                         hover:from-amber-700 hover:to-orange-700 disabled:opacity-50 disabled:cursor-not-allowed
                         transition-all duration-200 font-medium shadow-lg shadow-amber-500/25
                         hover:shadow-amber-500/40 disabled:hover:shadow-amber-500/25"
              >
                {saving ? 'Saving...' : 'Continue'}
              </button>

              <button
                type="button"
                onClick={handleSkip}
                className="w-full px-6 py-3 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white
                         transition-colors font-medium cursor-pointer"
              >
                Skip for now
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
