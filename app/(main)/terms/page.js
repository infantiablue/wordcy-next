'use client'

import Link from 'next/link'

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
            Terms of Service
          </h1>

          <div className="prose prose-gray dark:prose-invert max-w-none">
            <p className="text-gray-700 dark:text-gray-300 mb-6">
              Last updated: January 13, 2026
            </p>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Acceptance of Terms
              </h2>
              <p className="text-gray-700 dark:text-gray-300">
                By accessing and using Wordcy (&quot;the Service&quot;), you accept and agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our Service.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                User Accounts
              </h2>

              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2 mt-4">
                Registration
              </h3>
              <p className="text-gray-700 dark:text-gray-300">
                To use certain features of Wordcy, you must register for an account using one of our supported social login providers (Google, X/Twitter, or Instagram). You agree to provide accurate and complete information during registration.
              </p>

              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2 mt-4">
                Account Security
              </h3>
              <p className="text-gray-700 dark:text-gray-300">
                You are responsible for maintaining the security of your account and any activities that occur under your account. You must immediately notify us of any unauthorized use of your account.
              </p>

              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2 mt-4">
                Account Termination
              </h3>
              <p className="text-gray-700 dark:text-gray-300">
                We reserve the right to suspend or terminate your account at any time for violations of these Terms of Service or for any other reason we deem necessary.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                User Content
              </h2>

              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2 mt-4">
                Ownership
              </h3>
              <p className="text-gray-700 dark:text-gray-300">
                You retain ownership of the quotes and annotations you save to Wordcy. However, book metadata and cover images are sourced from third-party services (Google Books API) and may be subject to their own terms and conditions.
              </p>

              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2 mt-4">
                Public vs. Private Content
              </h3>
              <p className="text-gray-700 dark:text-gray-300">
                You can choose to make your quotes public or private. Public quotes may be visible to other users and may appear in the Explore section. By making content public, you grant Wordcy a non-exclusive license to display and distribute that content within the Service.
              </p>

              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2 mt-4">
                Content Guidelines
              </h3>
              <p className="text-gray-700 dark:text-gray-300">
                You agree not to post content that is:
              </p>
              <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 mt-2">
                <li>Illegal, harmful, or offensive</li>
                <li>Infringing on intellectual property rights</li>
                <li>Contains personal information of others without consent</li>
                <li>Spam or misleading</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Prohibited Activities
              </h2>
              <p className="text-gray-700 dark:text-gray-300">
                You may not:
              </p>
              <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 mt-2">
                <li>Use automated systems (bots, scrapers) to access the Service</li>
                <li>Attempt to gain unauthorized access to our systems or other users&apos; accounts</li>
                <li>Interfere with or disrupt the Service or servers</li>
                <li>Upload malware or malicious code</li>
                <li>Violate any applicable laws or regulations</li>
                <li>Impersonate others or misrepresent your affiliation with a person or entity</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Intellectual Property
              </h2>

              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2 mt-4">
                Wordcy Property
              </h3>
              <p className="text-gray-700 dark:text-gray-300">
                The Wordcy name, logo, design, and all related trademarks are the property of Wordcy. The Service and its original content, features, and functionality are owned by Wordcy and are protected by international copyright, trademark, and other intellectual property laws.
              </p>

              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2 mt-4">
                User Content License
              </h3>
              <p className="text-gray-700 dark:text-gray-300">
                By posting public content on Wordcy, you grant us a worldwide, non-exclusive, royalty-free license to use, reproduce, modify, and display your content solely for the purpose of operating and improving the Service.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Third-Party Services
              </h2>
              <p className="text-gray-700 dark:text-gray-300">
                Wordcy uses the following third-party services:
              </p>
              <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 mt-2">
                <li><strong>Google Books API</strong> - For book metadata and cover images</li>
                <li><strong>Social Login Providers</strong> - Google, X/Twitter, and Instagram for authentication</li>
                <li><strong>Supabase</strong> - For database hosting and authentication</li>
              </ul>
              <p className="text-gray-700 dark:text-gray-300 mt-2">
                Your use of these third-party services is subject to their respective terms and privacy policies.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Disclaimers
              </h2>
              <p className="text-gray-700 dark:text-gray-300">
                THE SERVICE IS PROVIDED &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
              </p>
              <p className="text-gray-700 dark:text-gray-300 mt-2">
                We do not warrant that the Service will be uninterrupted, secure, or error-free. We do not guarantee the accuracy, completeness, or reliability of any content obtained through the Service.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Limitation of Liability
              </h2>
              <p className="text-gray-700 dark:text-gray-300">
                TO THE MAXIMUM EXTENT PERMITTED BY LAW, WORDCY SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS OR REVENUES, WHETHER INCURRED DIRECTLY OR INDIRECTLY, OR ANY LOSS OF DATA, USE, GOODWILL, OR OTHER INTANGIBLE LOSSES, RESULTING FROM:
              </p>
              <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 mt-2">
                <li>Your access to or use of or inability to access or use the Service</li>
                <li>Any conduct or content of any third party on the Service</li>
                <li>Any content obtained from the Service</li>
                <li>Unauthorized access, use, or alteration of your transmissions or content</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Changes to Terms
              </h2>
              <p className="text-gray-700 dark:text-gray-300">
                We reserve the right to modify these Terms of Service at any time. We will notify users of any material changes by updating the &quot;Last updated&quot; date at the top of this page. Your continued use of the Service after any changes constitutes acceptance of the new Terms of Service.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Contact Information
              </h2>
              <p className="text-gray-700 dark:text-gray-300">
                If you have any questions about these Terms of Service, please contact us at{' '}
                <a href="mailto:info@wordcy.com" className="text-amber-700 dark:text-amber-300 hover:underline">
                  info@wordcy.com
                </a>
                .
              </p>
            </section>

            <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
              <Link
                href="/"
                className="text-amber-700 dark:text-amber-300 hover:underline"
              >
                ← Back to Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
