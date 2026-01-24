'use client'

import { useAuth } from '@/components/auth-provider'
import Link from 'next/link'

/**
 * Warning banner displayed on dashboard when user hasn't set a username.
 * Non-dismissible - persists until username is set.
 */
export function UsernameWarningBanner() {
  const { profile, loading } = useAuth()

  // Don't show if loading, no profile, or username already set
  if (loading || !profile || profile.username) {
    return null
  }

  return (
    <div className="mb-6 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">
          <svg
            className="w-5 h-5 text-amber-700 dark:text-amber-300 mt-0.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-amber-800 dark:text-amber-200">
            Complete your profile
          </h3>
          <p className="mt-1 text-sm text-amber-700 dark:text-amber-300">
            Set a username to get your public profile URL and share your quote collection with others.
          </p>
        </div>
        <Link
          href="/profile"
          className="flex-shrink-0 px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white text-sm font-medium rounded-lg transition-colors"
        >
          Set Username
        </Link>
      </div>
    </div>
  )
}
