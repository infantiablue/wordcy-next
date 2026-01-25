'use client'

import Link from 'next/link'

/**
 * TrendingTopics - Displays trending/popular topics as clickable pills
 * Used on Homepage and Explore page to drive traffic to topic pages
 */
export function TrendingTopics({ topics = [], title = 'Trending Topics', className = '' }) {
  if (!topics || topics.length === 0) {
    return null
  }

  return (
    <section className={className}>
      <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
        {title}
      </h2>
      <div className="flex flex-wrap gap-2">
        {topics.map((topic) => (
          <Link
            key={topic.slug}
            href={`/topics/${topic.slug}`}
            className="inline-flex items-center px-3 py-1.5 bg-white dark:bg-gray-800 rounded-full border border-gray-200 dark:border-gray-700 hover:border-amber-300 dark:hover:border-amber-700 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-all text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-amber-700 dark:hover:text-amber-300"
          >
            {topic.name}
            <span className="ml-1.5 text-xs text-gray-400 dark:text-gray-500">
              {topic.quote_count}
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}
