'use client'

import Link from 'next/link'
import { useCookieConsent } from './cookie-consent'
import { useToast } from './toast-provider'

export function CookieBanner() {
  const { acceptAll, rejectNonEssential, openPreferences } = useCookieConsent()
  const { showSuccess } = useToast()

  const handleAcceptAll = () => {
    const result = acceptAll()
    if (result?.type === 'success') {
      showSuccess(result.message)
    }
  }

  const handleRejectNonEssential = () => {
    const result = rejectNonEssential()
    if (result?.type === 'info') {
      showSuccess(result.message)
    }
  }

  return (
    <div
      id="cookie-consent-banner"
      className="fixed bottom-0 left-0 right-0 z-40"
      role="dialog"
      aria-labelledby="cookie-banner-title"
      aria-describedby="cookie-banner-description"
    >
      <div className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 shadow-lg">
        <div className="container mx-auto px-4 py-4 max-w-7xl">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            {/* Content */}
            <div className="flex-1">
              <h2
                id="cookie-banner-title"
                className="text-base font-semibold text-gray-900 dark:text-white mb-1"
              >
                Cookie Preferences
              </h2>
              <p
                id="cookie-banner-description"
                className="text-sm text-gray-600 dark:text-gray-400"
              >
                We use cookies to analyze site traffic and improve your experience.{' '}
                <Link
                  href="/privacy-policy"
                  className="text-amber-600 dark:text-amber-400 hover:underline"
                >
                  Learn more
                </Link>
              </p>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 shrink-0">
              <button
                onClick={openPreferences}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors cursor-pointer"
              >
                Manage Preferences
              </button>
              <button
                onClick={handleRejectNonEssential}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
              >
                Reject Non-Essential
              </button>
              <button
                onClick={handleAcceptAll}
                className="px-4 py-2 text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors cursor-pointer"
              >
                Accept All
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
