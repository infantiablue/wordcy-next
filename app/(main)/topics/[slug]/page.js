import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { createServiceClient } from '@/lib/supabase/service'
import { getTopicBySlug, getTopTopics } from '@/lib/queries/topics'
import { generateTopicMetadata } from '@/lib/seo/metadata'
import { generateTopicPageSchema, generateTopicFAQs } from '@/lib/seo/schemas'
import { getTopicBreadcrumbs } from '@/lib/seo/breadcrumbs'
import { getTopicSeoTitle, getTopicSeoDescription } from '@/lib/seo/topic-mapping'
import { Breadcrumbs } from '@/components/seo/breadcrumbs'
import { FAQSection } from '@/components/seo/faq-section'
import { TopicPageQuotes } from '@/components/topic-page-quotes'
import { CuratedQuotesSection } from '@/components/curated-quotes-section'

// ISR: Revalidate every 24 hours
export const revalidate = 86400

// Generate static params for top 15 topics
export async function generateStaticParams() {
  const supabase = createServiceClient()
  const topTopics = await getTopTopics(supabase, 15)
  return topTopics.map((topic) => ({ slug: topic.slug }))
}

// Cached data fetch
const getTopic = cache(async (slug) => {
  const supabase = createServiceClient()
  return getTopicBySlug(supabase, slug, 50) // Fetch up to 50 quotes
})

export async function generateMetadata({ params }) {
  const { slug } = await params
  const topic = await getTopic(slug)

  if (!topic) {
    return { title: 'Topic Not Found' }
  }

  return generateTopicMetadata(topic)
}

export default async function TopicDetailPage({ params }) {
  const { slug } = await params
  const topic = await getTopic(slug)

  if (!topic) {
    notFound()
  }

  const breadcrumbs = getTopicBreadcrumbs(topic)

  // Compute SEO values once, pass to generators to avoid redundant calls
  const seoTitle = getTopicSeoTitle(topic)
  const seoDescription = getTopicSeoDescription(topic)

  const faqs = generateTopicFAQs(topic, { seoTitle })
  const topicSchema = generateTopicPageSchema(topic, topic.quotes, { seoTitle, seoDescription })

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(topicSchema) }}
      />

      <div className="min-h-screen">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <Breadcrumbs items={breadcrumbs} />

            {/* Topic Header */}
            <header className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-8">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                {seoTitle}
              </h1>
              <p className="text-gray-700 dark:text-gray-300 mb-4">
                {topic.quote_count} quotes about {topic.name.toLowerCase()} from literature
              </p>
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                {seoDescription}
              </p>
            </header>

            {/* Curated "Best of" Section */}
            <CuratedQuotesSection quotes={topic.quotes} topicName={topic.name} />

            {/* All Quotes Section */}
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                All {topic.name} Quotes
              </h2>
              <TopicPageQuotes quotes={topic.quotes} topic={topic} />

              {topic.totalQuotes > 50 && (
                <div className="mt-6 text-center">
                  <Link
                    href={`/explore?topic=${encodeURIComponent(topic.slug)}`}
                    className="inline-flex items-center px-4 py-2 bg-amber-700 text-white rounded-lg hover:bg-amber-800 transition-colors"
                  >
                    View all {topic.totalQuotes} quotes
                  </Link>
                </div>
              )}
            </section>

            {/* Related Topics */}
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Explore More Topics
              </h2>
              <Link
                href="/topics"
                className="inline-flex items-center px-4 py-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow text-gray-700 dark:text-gray-300"
              >
                Browse all topics →
              </Link>
            </section>

            {/* FAQ Section */}
            <FAQSection faqs={faqs} />

            {/* Back to Topics */}
            <div className="mt-8 text-center">
              <Link
                href="/topics"
                className="text-amber-700 dark:text-amber-300 hover:underline"
              >
                ← Browse all topics
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
