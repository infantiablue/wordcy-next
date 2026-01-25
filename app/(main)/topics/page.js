import Link from 'next/link'
import { cache } from 'react'
import { createServiceClient } from '@/lib/supabase/service'
import { getAllTopics } from '@/lib/queries/topics'
import { generateTopicsIndexMetadata } from '@/lib/seo/metadata'
import { getTopicsIndexBreadcrumbs } from '@/lib/seo/breadcrumbs'
import { generateCollectionSchema, getTopItemsForSchema } from '@/lib/seo/schemas'
import { Breadcrumbs } from '@/components/seo/breadcrumbs'

// ISR: Revalidate every 24 hours
export const revalidate = 86400

// Cached data fetch
const getTopics = cache(async () => {
  const supabase = createServiceClient()
  return getAllTopics(supabase)
})

export async function generateMetadata() {
  const topics = await getTopics()
  return generateTopicsIndexMetadata(topics.length)
}

export default async function TopicsIndexPage() {
  const topics = await getTopics()
  const breadcrumbs = getTopicsIndexBreadcrumbs()

  // Generate schema with top topics for rich snippets
  const topTopics = getTopItemsForSchema(topics, {
    nameKey: 'name',
    slugKey: 'slug',
    urlPrefix: '/topics/',
    sortKey: 'quote_count',
    limit: 10,
  })

  const jsonLd = generateCollectionSchema({
    name: 'Quote Topics',
    description: `Explore quotes organized by ${topics.length} topics including love, wisdom, success, and more.`,
    url: `${process.env.NEXT_PUBLIC_BASE_URL || 'https://wordcy.com'}/topics`,
    itemCount: topics.length,
    items: topTopics,
    itemType: 'Thing',
  })

  // Group topics by category for display
  const topicCategories = {
    'Core Themes': ['love', 'life', 'wisdom', 'success', 'happiness', 'friendship', 'courage', 'change', 'hope', 'time', 'nature', 'truth', 'dreams', 'faith'],
    'Personal Growth': ['motivation', 'self-discovery', 'resilience', 'mindfulness'],
    'Emotions & Relationships': ['heartbreak', 'solitude', 'family', 'gratitude'],
    'Philosophy': ['stoicism', 'freedom', 'purpose', 'knowledge'],
    'Creativity & Beauty': ['creativity', 'beauty', 'books', 'writing'],
    'Adventure & Action': ['adventure', 'work', 'leadership'],
  }

  // Create a map for quick lookup
  const topicMap = new Map(topics.map(t => [t.slug, t]))

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="min-h-screen">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-6xl mx-auto">
            <Breadcrumbs items={breadcrumbs} />

            {/* Header */}
            <header className="mb-8">
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">
                Browse Quote Topics
              </h1>
              <p className="text-lg text-gray-700 dark:text-gray-300">
                Explore {topics.length} topics to find quotes that inspire, motivate, and resonate with you.
              </p>
            </header>

            {/* Topics by Category */}
            <div className="space-y-10">
              {Object.entries(topicCategories).map(([category, slugs]) => {
                const categoryTopics = slugs
                  .map(slug => topicMap.get(slug))
                  .filter(Boolean)
                  .filter(t => t.quote_count > 0)

                if (categoryTopics.length === 0) return null

                return (
                  <section key={category}>
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                      {category}
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                      {categoryTopics.map((topic) => (
                        <Link
                          key={topic.slug}
                          href={`/topics/${topic.slug}`}
                          className="group bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md hover:border-amber-300 dark:hover:border-amber-700 transition-all"
                        >
                          <h3 className="font-medium text-gray-900 dark:text-white group-hover:text-amber-700 dark:group-hover:text-amber-300 transition-colors">
                            {topic.name}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            {topic.quote_count} quotes
                          </p>
                        </Link>
                      ))}
                    </div>
                  </section>
                )
              })}
            </div>

            {/* All Topics List (for topics not in categories) */}
            {topics.filter(t => !Object.values(topicCategories).flat().includes(t.slug) && t.quote_count > 0).length > 0 && (
              <section className="mt-10">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                  Other Topics
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {topics
                    .filter(t => !Object.values(topicCategories).flat().includes(t.slug) && t.quote_count > 0)
                    .map((topic) => (
                      <Link
                        key={topic.slug}
                        href={`/topics/${topic.slug}`}
                        className="group bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md hover:border-amber-300 dark:hover:border-amber-700 transition-all"
                      >
                        <h3 className="font-medium text-gray-900 dark:text-white group-hover:text-amber-700 dark:group-hover:text-amber-300 transition-colors">
                          {topic.name}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                          {topic.quote_count} quotes
                        </p>
                      </Link>
                    ))}
                </div>
              </section>
            )}

            {/* Back to Explore */}
            <div className="mt-10 text-center">
              <Link
                href="/explore"
                className="text-amber-700 dark:text-amber-300 hover:underline"
              >
                ← Back to Explore
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
