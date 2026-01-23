'use client'

import Link from 'next/link'
import { useCookieConsent } from './cookie-consent'

export function Footer() {
  const { openPreferences } = useCookieConsent()

  return (
    <footer className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-gray-500">
          <span>© 2025 Wordcy</span>
          <span>·</span>
          <Link
            href="/privacy"
            className="hover:text-amber-700 dark:hover:text-amber-300 transition-colors"
          >
            Privacy Policy
          </Link>
          <span>·</span>
          <Link
            href="/terms"
            className="hover:text-amber-700 dark:hover:text-amber-300 transition-colors"
          >
            Terms of Service
          </Link>
          <span>·</span>
          <button
            onClick={openPreferences}
            className="hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer"
          >
            Cookie Settings
          </button>
          <span>·</span>
          <a
            href="mailto:info@wordcy.com"
            className="hover:text-amber-700 dark:hover:text-amber-300 transition-colors"
          >
            Contact
          </a>
        </div>
      </div>
    </footer>
  )
}
