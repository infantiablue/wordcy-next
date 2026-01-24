'use client'

import { GoogleIcon } from '@/components/icons/google-icon'
import { XIcon } from '@/components/icons/x-icon'
import { ButtonSkeleton } from '@/components/skeletons/button-skeleton'

/**
 * Shared social authentication buttons component
 * Used by both login and signup pages for OAuth provider buttons
 *
 * @param {Function} onAuth - Callback when a provider button is clicked, receives provider name
 * @param {boolean} loading - Whether auth action is in progress
 * @param {Object} providers - Provider configuration { google: boolean, x: boolean }
 * @param {boolean} providersLoading - Whether provider config is still loading
 * @param {string} mode - 'signin' or 'signup' for button labels
 */
export function SocialAuthButtons({
  onAuth,
  loading = false,
  providers = { google: true, x: false },
  providersLoading = false,
  mode = 'signin'
}) {
  // Show skeleton while loading provider config
  if (providersLoading) {
    return (
      <div className="space-y-3 mb-6">
        <ButtonSkeleton />
      </div>
    )
  }

  const hasAnyProvider = providers.google || providers.x

  if (!hasAnyProvider) {
    return (
      <div className="text-center text-gray-700 dark:text-gray-300 mb-6">
        No {mode === 'signin' ? 'sign-in' : 'sign-up'} methods available. Please contact support.
      </div>
    )
  }

  return (
    <div className="space-y-3 mb-6">
      {providers.google && (
        <button
          type="button"
          onClick={() => onAuth('google')}
          disabled={loading}
          className="w-full bg-white dark:bg-gray-700 text-gray-900 dark:text-white py-3 px-6 rounded-lg font-medium hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 transition-all duration-200 flex items-center justify-center space-x-3 border border-gray-200 dark:border-gray-600 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-md transform hover:scale-[1.01] cursor-pointer"
        >
          <GoogleIcon />
          <span>Continue with Google</span>
        </button>
      )}

      {providers.x && (
        <button
          type="button"
          onClick={() => onAuth('x')}
          disabled={loading}
          className="w-full bg-black dark:bg-white text-white dark:text-black py-3 px-6 rounded-lg font-medium hover:bg-gray-800 dark:hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 transition-all duration-200 flex items-center justify-center space-x-3 border border-gray-200 dark:border-gray-600 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-md transform hover:scale-[1.01] cursor-pointer"
          aria-label={`${mode === 'signin' ? 'Sign in' : 'Sign up'} with X`}
        >
          <XIcon />
          <span>Continue with X</span>
        </button>
      )}

      {/* Privacy reassurance */}
      {mode === 'signup' && (
        <p className="text-center text-xs text-gray-500 dark:text-gray-400 mt-3">
          We only access your email and name. Your data stays private.
        </p>
      )}
    </div>
  )
}
