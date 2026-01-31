import Link from 'next/link'
import { getTopicDisplayName } from '@/lib/constants/topics'

/**
 * Related Topics component for internal linking
 * Displays clickable pills linking to related topic pages
 *
 * @param {Object} props
 * @param {string} props.currentSlug - Current topic slug (to avoid self-linking)
 * @param {string[]} props.relatedSlugs - Array of related topic slugs
 */
export function RelatedTopics({ currentSlug, relatedSlugs }) {
  // Filter out current topic, handle null/undefined input
  const filteredSlugs = relatedSlugs?.filter((slug) => slug !== currentSlug) || []

  if (filteredSlugs.length === 0) {
    return null
  }

  return (
    <section className="mb-8">
      <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Related Topics</h2>
      <div className="flex flex-wrap gap-2">
        {filteredSlugs.map((slug) => (
          <Link
            key={slug}
            href={`/topics/${slug}`}
            className="inline-flex items-center px-4 py-2 bg-white dark:bg-gray-800 rounded-full border border-gray-200 dark:border-gray-700 hover:border-amber-700 dark:hover:border-amber-300 hover:shadow-sm transition-all text-gray-700 dark:text-gray-300 hover:text-amber-700 dark:hover:text-amber-300"
          >
            {getTopicDisplayName(slug)}
          </Link>
        ))}
        <Link
          href="/topics"
          className="inline-flex items-center px-4 py-2 text-amber-700 dark:text-amber-300 hover:underline"
        >
          Browse all →
        </Link>
      </div>
    </section>
  )
}
