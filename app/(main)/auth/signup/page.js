'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import RandomQuote from '@/components/random-quote'
import { devError } from '@/lib/utils'

const DEFAULT_PROVIDERS = { google: true, twitter: false }

// Skeleton loading component
const ButtonSkeleton = () => (
  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-lg h-12 animate-pulse"></div>
)

// Social Signup Buttons Component - dynamically renders based on enabled providers
const SocialSignupButtons = ({ onSocialSignup, loading, providers, providersLoading }) => {
  if (providersLoading) {
    return (
      <div className="space-y-3 mb-6">
        <ButtonSkeleton />
      </div>
    )
  }

  const hasAnyProvider = providers.google || providers.twitter

  if (!hasAnyProvider) {
    return (
      <div className="text-center text-gray-700 dark:text-gray-300 mb-6">
        No sign-up methods available. Please contact support.
      </div>
    )
  }

  return (
    <div className="space-y-3 mb-6">
      {providers.google && (
        <button
          type="button"
          onClick={() => onSocialSignup('google')}
          disabled={loading}
          className="w-full bg-white dark:bg-gray-700 text-gray-900 dark:text-white py-3 px-6 rounded-lg font-medium hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 transition-all duration-200 flex items-center justify-center space-x-3 border border-gray-200 dark:border-gray-600 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-md transform hover:scale-[1.01]"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          <span>Continue with Google</span>
        </button>
      )}

      {providers.twitter && (
        <button
          type="button"
          onClick={() => onSocialSignup('twitter')}
          disabled={loading}
          className="w-full bg-black dark:bg-white text-white dark:text-black py-3 px-6 rounded-lg font-medium hover:bg-gray-800 dark:hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 transition-all duration-200 flex items-center justify-center space-x-3 border border-gray-200 dark:border-gray-600 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-md transform hover:scale-[1.01]"
          aria-label="Sign up with X"
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
          </svg>
          <span>Continue with X</span>
        </button>
      )}
    </div>
  )
}

export default function SignupPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)
  const [providers, setProviders] = useState(DEFAULT_PROVIDERS)
  const [providersLoading, setProvidersLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  // Fetch enabled auth providers
  const fetchProviders = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/auth-providers')
      if (response.ok) {
        const data = await response.json()
        setProviders(data.providers || DEFAULT_PROVIDERS)
      }
    } catch (error) {
      devError('Failed to fetch auth providers:', error)
    } finally {
      setProvidersLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchProviders()
  }, [fetchProviders])

  const handleEmailSignup = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      setLoading(false)
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      setLoading(false)
      return
    }

    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      })

      if (error) throw error

      setSuccess(true)
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSocialSignup = async (provider) => {
    setLoading(true)
    setError(null)

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/api/auth/callback`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      })

      if (error) throw error
    } catch (error) {
      setError(error.message)
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        {/* Background with dark mode support */}
        <div className="absolute inset-0 bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
          <div className="absolute inset-0 opacity-30 dark:opacity-20">
            <div
              className="w-full h-full"
              style={{
                backgroundImage: `
                  radial-gradient(circle at 20% 20%, rgba(217, 119, 6, 0.15) 0%, transparent 50%),
                  radial-gradient(circle at 80% 80%, rgba(245, 158, 11, 0.1) 0%, transparent 50%),
                  radial-gradient(circle at 40% 40%, rgba(251, 191, 36, 0.1) 0%, transparent 50%),
                  linear-gradient(135deg, transparent 40%, rgba(217, 119, 6, 0.03) 50%, transparent 60%)
                `,
                backgroundSize: '400px 400px, 300px 300px, 200px 200px, 100% 100%'
              }}
            />
          </div>
        </div>

        <div className="relative z-10 min-h-screen flex items-center justify-center px-4">
          <div className="max-w-md w-full text-center">
            <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm rounded-2xl shadow-2xl p-8 border border-amber-100 dark:border-gray-700">
              <div className="bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 p-4 rounded-lg mb-4">
                <h3 className="font-semibold mb-2">Check your email!</h3>
                <p className="text-sm">
                  We&apos;ve sent you a confirmation email. Please check your inbox and click the link to verify your account.
                </p>
              </div>
              <Link href="/auth/login" className="inline-block text-amber-700 dark:text-amber-300 hover:text-amber-800 dark:hover:text-amber-200 text-sm font-medium underline">
                Back to login
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background with dark mode support */}
      <div className="absolute inset-0 bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <div className="absolute inset-0 opacity-30 dark:opacity-20">
          <div
            className="w-full h-full"
            style={{
              backgroundImage: `
                radial-gradient(circle at 20% 20%, rgba(217, 119, 6, 0.15) 0%, transparent 50%),
                radial-gradient(circle at 80% 80%, rgba(245, 158, 11, 0.1) 0%, transparent 50%),
                radial-gradient(circle at 40% 40%, rgba(251, 191, 36, 0.1) 0%, transparent 50%),
                linear-gradient(135deg, transparent 40%, rgba(217, 119, 6, 0.03) 50%, transparent 60%)
              `,
              backgroundSize: '400px 400px, 300px 300px, 200px 200px, 100% 100%'
            }}
          />
        </div>

        {/* Floating geometric shapes */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-amber-200/20 dark:bg-amber-500/10 rounded-full blur-xl"></div>
          <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-yellow-200/20 dark:bg-amber-600/10 rounded-full blur-2xl"></div>
          <div className="absolute top-3/4 left-1/3 w-24 h-24 bg-orange-200/20 dark:bg-orange-500/10 rounded-full blur-lg"></div>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex flex-col lg:flex-row">
        {/* Left Side - Welcome Message */}
        <div className="w-full lg:w-1/2 p-4 md:p-6 lg:p-8 flex flex-col justify-center">
          <div className="text-center lg:text-left px-2">
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 dark:text-white mb-4 lg:mb-6 leading-tight">
              Join Wordcy
            </h1>
            <p className="text-lg md:text-xl text-gray-700 dark:text-gray-300 mb-6 md:mb-8 leading-relaxed">
              Start your journey of collecting and sharing memorable quotes from your favorite books.
            </p>

            {/* Random Quote from different books */}
            <RandomQuote />

            {/* Back to Home Link */}
            <Link
              href="/"
              className="inline-flex items-center text-amber-700 dark:text-amber-300 hover:text-amber-800 dark:hover:text-amber-300 transition-colors duration-200 text-sm md:text-base group"
            >
              <svg className="w-4 h-4 mr-2 transition-transform group-hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Home
            </Link>
          </div>
        </div>

        {/* Right Side - Signup Form */}
        <div className="w-full lg:w-1/2 p-4 md:p-6 lg:p-8 flex flex-col justify-center">
          <div className="max-w-md mx-auto w-full">
            {/* Signup Card */}
            <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm rounded-2xl shadow-2xl p-6 md:p-8 border border-white/20 dark:border-gray-700">
              <div className="text-center mb-6 md:mb-8">
                <h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-2">
                  Create Account
                </h2>
                <p className="text-gray-700 dark:text-gray-300">
                  Start saving your favorite quotes
                </p>
              </div>

              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-3 rounded-lg text-sm mb-6 border border-red-200 dark:border-red-800 animate-in slide-in-from-top-1 duration-300">
                  {error}
                </div>
              )}

              {/* Social Signup Buttons */}
              <SocialSignupButtons
                onSocialSignup={handleSocialSignup}
                loading={loading}
                providers={providers}
                providersLoading={providersLoading}
              />

              {/* TODO: Re-enable email signup when needed
              <div className="relative mb-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200 dark:border-gray-600" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-3 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                    Or continue with email
                  </span>
                </div>
              </div>

              <form onSubmit={handleEmailSignup} className="space-y-4">
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Email address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 hover:border-gray-300 dark:hover:border-gray-500"
                    placeholder="Enter your email"
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Password
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 hover:border-gray-300 dark:hover:border-gray-500"
                    placeholder="Create a password"
                  />
                </div>

                <div>
                  <label htmlFor="confirm-password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Confirm Password
                  </label>
                  <input
                    id="confirm-password"
                    name="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 hover:border-gray-300 dark:hover:border-gray-500"
                    placeholder="Confirm your password"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-amber-700 text-white py-3 px-6 rounded-lg font-medium hover:bg-amber-800 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transform hover:scale-[1.01]"
                >
                  {loading ? (
                    <div className="flex items-center justify-center space-x-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                      <span>Creating account...</span>
                    </div>
                  ) : (
                    'Sign up'
                  )}
                </button>
              </form>

              <div className="text-center text-sm mt-6 pt-6 border-t border-gray-200 dark:border-gray-600">
                <span className="text-gray-700 dark:text-gray-300">
                  Already have an account?{' '}
                </span>
                <Link
                  href="/auth/login"
                  className="font-medium text-amber-700 dark:text-amber-300 hover:text-amber-800 dark:hover:text-amber-200 transition-colors duration-200 hover:underline"
                >
                  Sign in
                </Link>
              </div>
              */}

              {/* Sign In Link */}
              <div className="text-center text-sm mt-6 pt-6 border-t border-gray-200 dark:border-gray-600">
                <span className="text-gray-700 dark:text-gray-300">
                  Already have an account?{' '}
                </span>
                <Link
                  href="/auth/login"
                  className="font-medium text-amber-700 dark:text-amber-300 hover:text-amber-800 dark:hover:text-amber-200 transition-colors duration-200 hover:underline"
                >
                  Sign in
                </Link>
              </div>

              {/* Additional CTAs */}
              <div className="text-center mt-4">
                <Link
                  href="/explore"
                  className="text-xs text-gray-700 dark:text-gray-300 hover:text-gray-700 dark:hover:text-gray-300 hover:underline transition-colors duration-200"
                >
                  Browse public quotes without signing up
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}