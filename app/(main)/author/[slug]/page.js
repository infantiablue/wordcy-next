import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { createServiceClient } from '@/lib/supabase/service'
import { getAuthorBySlug, getTopAuthors } from '@/lib/queries/authors'
import { slugifyBook } from '@/lib/queries/books'
import { generateAuthorMetadata } from '@/lib/seo/metadata'
import { generateAuthorSchema, generateAuthorFAQs } from '@/lib/seo/schemas'
import { getAuthorBreadcrumbs } from '@/lib/seo/breadcrumbs'
import { Breadcrumbs } from '@/components/seo/breadcrumbs'
import { FAQSection } from '@/components/seo/faq-section'
import { getBookCoverUrl } from '@/lib/utils'

// ISR: Revalidate every 24 hours
export const revalidate = 86400

// Generate static params for top 50 authors
export async function generateStaticParams() {
  const supabase = createServiceClient()
  const topAuthors = await getTopAuthors(supabase, 50)
  return topAuthors.map((author) => ({ slug: author.slug }))
}

// Cached data fetch
const getAuthor = cache(async (slug) => {
  const supabase = createServiceClient()
  return getAuthorBySlug(supabase, slug)
})

export async function generateMetadata({ params }) {
  const { slug } = await params
  const author = await getAuthor(slug)

  if (!author) {
    return { title: 'Author Not Found' }
  }

  return generateAuthorMetadata(author)
}

export default async function AuthorDetailPage({ params }) {
  const { slug } = await params
  const author = await getAuthor(slug)

  if (!author) {
    notFound()
  }

  const breadcrumbs = getAuthorBreadcrumbs(author)
  const faqs = generateAuthorFAQs(author)
  const authorSchema = generateAuthorSchema(author)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(authorSchema) }}
      />

      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <Breadcrumbs items={breadcrumbs} />

            {/* Author Header */}
            <header className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-8">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                {author.name}
              </h1>
              <p className="text-gray-700 dark:text-gray-300 mb-4">
                {author.totalQuotes} quotes from {author.totalBooks} book{author.totalBooks !== 1 ? 's' : ''}
              </p>

              {/* AI-generated bio (if available and reviewed) */}
              {author.bio_summary && author.ai_reviewed && (
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                    {author.bio_summary}
                  </p>
                  {author.writing_style && (
                    <p className="text-gray-600 dark:text-gray-400 mt-2 text-sm italic">
                      {author.writing_style}
                    </p>
                  )}
                  {author.notable_themes && author.notable_themes.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {author.notable_themes.map((theme, i) => (
                        <span
                          key={i}
                          className="px-2 py-1 text-xs rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300"
                        >
                          {theme}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </header>

            {/* Books Section */}
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Books by {author.name}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {author.books.map((book) => {
                  const bookSlug = slugifyBook(book.title, book.author)
                  const coverUrl = getBookCoverUrl(book)

                  return (
                    <Link
                      key={book.id}
                      href={`/book/${bookSlug}`}
                      className="block bg-white dark:bg-gray-800 rounded-lg p-3 hover:shadow-md transition-shadow text-center"
                    >
                      {coverUrl ? (
                        <Image
                          src={coverUrl}
                          alt={book.title}
                          width={80}
                          height={120}
                          className="mx-auto mb-2 rounded shadow-sm object-cover"
                          style={{ width: 80, height: 120 }}
                        />
                      ) : (
                        <div className="w-20 h-30 mx-auto mb-2 bg-gradient-to-br from-amber-500 to-orange-600 rounded flex items-center justify-center">
                          <span className="text-2xl text-white">📖</span>
                        </div>
                      )}
                      <p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-2">
                        {book.title}
                      </p>
                      {book.publication_year && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {book.publication_year}
                        </p>
                      )}
                    </Link>
                  )
                })}
              </div>
            </section>

            {/* Popular Quotes Section */}
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Popular Quotes
              </h2>
              <div className="space-y-4">
                {author.quotes.map((quote) => (
                  <Link
                    key={quote.id}
                    href={`/q/${quote.id}`}
                    className="block bg-white dark:bg-gray-800 rounded-lg p-4 hover:shadow-md transition-shadow"
                  >
                    <blockquote className="text-gray-700 dark:text-gray-300 italic line-clamp-3 leading-relaxed">
                      &ldquo;{quote.content}&rdquo;
                    </blockquote>
                    <div className="flex items-center justify-between mt-3 text-sm">
                      <span className="text-gray-500 dark:text-gray-400">
                        {quote.like_count > 0 && `${quote.like_count} likes`}
                      </span>
                      <span className="text-amber-700 dark:text-amber-300">
                        Read more →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              {author.totalQuotes > 20 && (
                <div className="mt-6 text-center">
                  <Link
                    href={`/explore?author=${encodeURIComponent(author.name)}`}
                    className="inline-flex items-center px-4 py-2 bg-amber-700 text-white rounded-lg hover:bg-amber-800 transition-colors"
                  >
                    View all {author.totalQuotes} quotes
                  </Link>
                </div>
              )}
            </section>

            {/* FAQ Section */}
            <FAQSection faqs={faqs} />

            {/* Back to Authors */}
            <div className="mt-8 text-center">
              <Link
                href="/authors"
                className="text-amber-700 dark:text-amber-300 hover:underline"
              >
                ← Browse all authors
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
