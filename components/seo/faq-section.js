'use client'

import { generateFAQSchema } from '@/lib/seo/schemas'

/**
 * FAQ Section with JSON-LD schema
 *
 * @param {Object} props
 * @param {Array} props.faqs - Array of { question, answer } objects
 * @param {string} props.title - Section title (optional)
 */
export function FAQSection({ faqs, title = 'Frequently Asked Questions' }) {
  if (!faqs || faqs.length === 0) return null

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(generateFAQSchema(faqs)),
        }}
      />
      <section className="mt-8">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          {title}
        </h2>
        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <div
              key={index}
              className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-100 dark:border-gray-700"
            >
              <h3 className="font-medium text-gray-900 dark:text-white mb-2">
                {faq.question}
              </h3>
              <p className="text-gray-700 dark:text-gray-300 text-sm">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
