'use client'

import Link from 'next/link'
import { generateBreadcrumbSchema } from '@/lib/seo/schemas'

/**
 * Breadcrumb navigation with JSON-LD schema
 *
 * @param {Object} props
 * @param {Array} props.items - Array of { name, href, url } objects
 */
export function Breadcrumbs({ items }) {
  if (!items || items.length === 0) return null

  const schemaItems = items.map((item) => ({
    name: item.name,
    url: item.url,
  }))

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(generateBreadcrumbSchema(schemaItems)),
        }}
      />
      <nav aria-label="Breadcrumb" className="mb-4">
        <ol className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400 flex-wrap">
          {items.map((item, index) => (
            <li key={item.href} className="flex items-center">
              {index > 0 && (
                <svg
                  className="mx-2 h-4 w-4 text-gray-400 dark:text-gray-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              )}
              {index === items.length - 1 ? (
                <span className="text-gray-900 dark:text-white font-medium truncate max-w-[200px]">
                  {item.name}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="text-amber-700 dark:text-amber-300 hover:underline truncate max-w-[150px]"
                >
                  {item.name}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </>
  )
}
