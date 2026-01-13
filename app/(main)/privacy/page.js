'use client'

import Link from 'next/link'
import { useCookieConsent } from '@/components/cookie-consent'

export default function PrivacyPolicyPage() {
  const { openPreferences } = useCookieConsent()

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
            Privacy Policy
          </h1>

          <div className="prose prose-gray dark:prose-invert max-w-none">
            <p className="text-gray-700 dark:text-gray-300 mb-6">
              Last updated: January 6, 2025
            </p>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Introduction
              </h2>
              <p className="text-gray-700 dark:text-gray-300">
                Wordcy (&quot;we&quot;, &quot;our&quot;, or &quot;us&quot;) is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and safeguard your information when you use our website.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Information We Collect
              </h2>

              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2 mt-4">
                Account Information
              </h3>
              <p className="text-gray-700 dark:text-gray-300">
                When you create an account, we collect your email address and profile information from your social login provider (Google, X, or Instagram).
              </p>

              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2 mt-4">
                User Content
              </h3>
              <p className="text-gray-700 dark:text-gray-300">
                We store the quotes and book information you save to your account.
              </p>

              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2 mt-4">
                Analytics Data (with consent)
              </h3>
              <p className="text-gray-700 dark:text-gray-300">
                If you consent to analytics cookies, we use Google Analytics 4 to collect:
              </p>
              <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 mt-2">
                <li>Pages visited and time spent on pages</li>
                <li>Device type and browser information</li>
                <li>Geographic region (country/city level)</li>
                <li>Referral sources (how you found us)</li>
              </ul>
              <p className="text-gray-700 dark:text-gray-300 mt-2">
                This data is collected anonymously and helps us improve our service.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Cookies We Use
              </h2>

              <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 mb-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Essential Cookies
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  These cookies are necessary for the website to function and cannot be disabled. They include session cookies for authentication and security.
                </p>
              </div>

              <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Analytics Cookies (Optional)
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  Google Analytics cookies (starting with <code className="bg-gray-200 dark:bg-gray-700 px-1 rounded">_ga</code>) help us understand how visitors use our site. These are only enabled with your consent.
                </p>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Managing Your Cookie Preferences
              </h2>
              <p className="text-gray-700 dark:text-gray-300">
                You can manage your cookie preferences at any time by clicking the button below.
              </p>
              <button
                onClick={openPreferences}
                className="mt-4 px-4 py-2 text-sm font-medium text-white bg-amber-700 hover:bg-amber-800 rounded-lg transition-colors cursor-pointer"
              >
                Manage Cookie Preferences
              </button>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Data Retention
              </h2>
              <p className="text-gray-700 dark:text-gray-300">
                Your account data is retained as long as your account is active. Analytics data is retained for 14 months, after which it is automatically deleted by Google Analytics.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Your Rights
              </h2>
              <p className="text-gray-700 dark:text-gray-300">
                You have the right to:
              </p>
              <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 mt-2">
                <li>Access your personal data</li>
                <li>Request deletion of your account and data</li>
                <li>Opt out of analytics tracking at any time</li>
                <li>Export your quotes and data</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Third-Party Services
              </h2>
              <p className="text-gray-700 dark:text-gray-300">
                We use the following third-party services:
              </p>
              <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 mt-2">
                <li>
                  <strong>Supabase</strong> - Database and authentication (
                  <a href="https://supabase.com/privacy" className="text-amber-700 dark:text-amber-300 hover:underline" target="_blank" rel="noopener noreferrer">
                    Privacy Policy
                  </a>
                  )
                </li>
                <li>
                  <strong>Google Analytics 4</strong> - Website analytics (
                  <a href="https://policies.google.com/privacy" className="text-amber-700 dark:text-amber-300 hover:underline" target="_blank" rel="noopener noreferrer">
                    Privacy Policy
                  </a>
                  )
                </li>
                <li>
                  <strong>Google Books API</strong> - Book information (
                  <a href="https://policies.google.com/privacy" className="text-amber-700 dark:text-amber-300 hover:underline" target="_blank" rel="noopener noreferrer">
                    Privacy Policy
                  </a>
                  )
                </li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Contact Us
              </h2>
              <p className="text-gray-700 dark:text-gray-300">
                If you have any questions about this Privacy Policy, please contact us at{' '}
                <a href="mailto:privacy@wordcy.com" className="text-amber-700 dark:text-amber-300 hover:underline">
                  privacy@wordcy.com
                </a>
                .
              </p>
            </section>
          </div>

          <div className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-700">
            <Link
              href="/dashboard"
              className="text-amber-700 dark:text-amber-300 hover:underline"
            >
              &larr; Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
