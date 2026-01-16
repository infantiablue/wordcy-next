import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { createServiceClient } from '@/lib/supabase/service'
import { getBookBySlug, getTopBooks } from '@/lib/queries/books'
import { generateBookMetadata } from '@/lib/seo/metadata'
import { generateBookSchema, generateBookFAQs } from '@/lib/seo/schemas'
import { getBookBreadcrumbs } from '@/lib/seo/breadcrumbs'
import { Breadcrumbs } from '@/components/seo/breadcrumbs'
import { FAQSection } from '@/components/seo/faq-section'
import { getBookCoverUrl } from '@/lib/utils'

// ISR: Revalidate every 24 hours
export const revalidate = 86400

// Generate static params for top 50 books
export async function generateStaticParams() {
  const supabase = createServiceClient()
  const topBooks = await getTopBooks(supabase, 50)
  return topBooks.map((book) => ({ slug: book.slug }))
}

// Cached data fetch
const getBook = cache(async (slug) => {
  const supabase = createServiceClient()
  return getBookBySlug(supabase, slug)
})

export async function generateMetadata({ params }) {
  const { slug } = await params
  const book = await getBook(slug)

  if (!book) {
    return { title: 'Book Not Found' }
  }

  return generateBookMetadata(book)
}

export default async function BookDetailPage({ params }) {
  const { slug } = await params
  const book = await getBook(slug)

  if (!book) {
    notFound()
  }

  const breadcrumbs = getBookBreadcrumbs(book, book.authorSlug)
  const faqs = generateBookFAQs(book)
  const bookSchema = generateBookSchema(book)
  const coverUrl = getBookCoverUrl(book)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(bookSchema) }}
      />

      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <Breadcrumbs items={breadcrumbs} />

            {/* Book Header */}
            <header className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-8">
              <div className="flex flex-col sm:flex-row gap-6">
                {/* Book Cover */}
                <div className="flex-shrink-0 mx-auto sm:mx-0">
                  {coverUrl ? (
                    <Image
                      src={coverUrl}
                      alt={book.title}
                      width={160}
                      height={240}
                      priority
                      className="rounded-lg shadow-lg object-cover"
                      style={{ width: 160, height: 240 }}
                      unoptimized={coverUrl?.includes('books.google') || coverUrl?.includes('googleusercontent')}
                    />
                  ) : (
                    <div
                      className="w-40 h-60 bg-gradient-to-br from-amber-500 to-orange-600 rounded-lg shadow-lg flex items-center justify-center"
                    >
                      <span className="text-5xl text-white">📖</span>
                    </div>
                  )}
                </div>

                {/* Book Details */}
                <div className="flex-1 text-center sm:text-left">
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-2">
                    {book.title}
                  </h1>
                  <p className="text-lg text-gray-700 dark:text-gray-300 mb-2">
                    by{' '}
                    <Link
                      href={`/author/${book.authorSlug}`}
                      className="text-amber-700 dark:text-amber-300 hover:underline"
                    >
                      {book.author}
                    </Link>
                  </p>
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    {book.totalQuotes} quote{book.totalQuotes !== 1 ? 's' : ''}
                  </p>

                  {/* Book metadata */}
                  <div className="flex flex-wrap gap-4 text-sm text-gray-500 dark:text-gray-400 justify-center sm:justify-start">
                    {book.publication_year && (
                      <span>Published: {book.publication_year}</span>
                    )}
                    {book.page_count && (
                      <span>{book.page_count} pages</span>
                    )}
                    {book.publisher && (
                      <span>{book.publisher}</span>
                    )}
                  </div>

                  {/* ISBN if available */}
                  {(book.isbn || book.isbn_13) && (
                    <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">
                      ISBN: {book.isbn_13 || book.isbn}
                    </p>
                  )}
                </div>
              </div>

              {/* Book description if available */}
              {book.description && (
                <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed line-clamp-4">
                    {book.description}
                  </p>
                </div>
              )}
            </header>

            {/* Quotes Section */}
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Quotes from &ldquo;{book.title}&rdquo;
              </h2>
              <div className="space-y-4">
                {book.quotes.map((quote) => (
                  <Link
                    key={quote.id}
                    href={`/q/${quote.id}`}
                    className="block bg-white dark:bg-gray-800 rounded-lg p-4 hover:shadow-md transition-shadow"
                  >
                    <blockquote className="text-gray-700 dark:text-gray-300 italic line-clamp-4 leading-relaxed">
                      &ldquo;{quote.content}&rdquo;
                    </blockquote>
                    <div className="flex items-center justify-between mt-3 text-sm">
                      <div className="flex items-center gap-3 text-gray-500 dark:text-gray-400">
                        {quote.page_number && (
                          <span>p. {quote.page_number}</span>
                        )}
                        {quote.like_count > 0 && (
                          <span>{quote.like_count} likes</span>
                        )}
                      </div>
                      <span className="text-amber-700 dark:text-amber-300">
                        Read more →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              {book.totalQuotes > 50 && (
                <div className="mt-6 text-center">
                  <Link
                    href={`/explore?book=${encodeURIComponent(book.title)}`}
                    className="inline-flex items-center px-4 py-2 bg-amber-700 text-white rounded-lg hover:bg-amber-800 transition-colors"
                  >
                    View all {book.totalQuotes} quotes
                  </Link>
                </div>
              )}
            </section>

            {/* More by Author */}
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                More by {book.author}
              </h2>
              <Link
                href={`/author/${book.authorSlug}`}
                className="inline-flex items-center px-4 py-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow text-gray-700 dark:text-gray-300"
              >
                View all books by {book.author} →
              </Link>
            </section>

            {/* FAQ Section */}
            <FAQSection faqs={faqs} />

            {/* Back to Books */}
            <div className="mt-8 text-center">
              <Link
                href="/books-browse"
                className="text-amber-700 dark:text-amber-300 hover:underline"
              >
                ← Browse all books
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
