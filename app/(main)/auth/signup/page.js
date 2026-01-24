'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import RandomQuote from '@/components/random-quote'
import { SocialAuthButtons } from '@/components/auth/social-auth-buttons'
import { AuthPageBackground } from '@/components/auth/auth-page-background'
import { useAuthProviders } from '@/hooks/useAuthProviders'
import { AUTH_EVENTS } from '@/lib/auth-logger'

export default function SignupPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const { providers, loading: providersLoading } = useAuthProviders()
  const supabase = createClient()

  const handleSocialSignup = async (provider) => {
    setLoading(true)
    setError(null)

    // Log signup attempt (fire-and-forget)
    fetch('/api/auth/log-event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventType: AUTH_EVENTS.SIGNUP_ATTEMPT, provider })
    }).catch(() => {}) // Ignore errors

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

  return (
    <AuthPageBackground>
      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex flex-col lg:flex-row">
        {/* Welcome Message - order-2 on mobile (appears second), order-1 on desktop (left) */}
        <div className="w-full lg:w-1/2 p-4 md:p-6 lg:p-8 flex flex-col justify-center order-2 lg:order-1">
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
              className="inline-flex items-center text-amber-700 dark:text-amber-300 hover:text-amber-800 dark:hover:text-amber-200 transition-colors duration-200 text-sm md:text-base group"
            >
              <svg className="w-4 h-4 mr-2 transition-transform group-hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Home
            </Link>
          </div>
        </div>

        {/* Signup Form - order-1 on mobile (appears first), order-2 on desktop (right) */}
        <div className="w-full lg:w-1/2 p-4 md:p-6 lg:p-8 flex flex-col justify-start lg:justify-center order-1 lg:order-2">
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
                <p className="text-gray-700 dark:text-gray-300 text-sm mt-2">
                  Free forever • No credit card required
                </p>
              </div>

              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-3 rounded-lg text-sm mb-6 border border-red-200 dark:border-red-800 animate-in slide-in-from-top-1 duration-300">
                  {error}
                </div>
              )}

              {/* Value props - moved above social buttons for mobile visibility */}
              <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300 mb-4">
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-green-600 dark:text-green-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  <span>Save unlimited quotes</span>
                </div>
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-green-600 dark:text-green-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  <span>Organize by book & author</span>
                </div>
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-green-600 dark:text-green-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  <span>Access on any device</span>
                </div>
              </div>

              {/* Speed indicator */}
              <p className="text-center text-xs text-gray-500 dark:text-gray-400 mb-4">
                Takes less than 10 seconds
              </p>

              {/* Social Signup Buttons */}
              <SocialAuthButtons
                onAuth={handleSocialSignup}
                loading={loading}
                providers={providers}
                providersLoading={providersLoading}
                mode="signup"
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
    </AuthPageBackground>
  )
}