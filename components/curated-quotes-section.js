'use client'

import Link from 'next/link'
import { slugifyAuthor } from '@/lib/queries/authors'
import { slugifyBook } from '@/lib/queries/books'

/**
 * CuratedQuotesSection - Featured quotes section for topic pages
 * Displays top 3 quotes by like_count with author/book links for SEO
 */
export function CuratedQuotesSection({ quotes = [], topicName = 'Topic' }) {
  // Only show if we have quotes
  if (!quotes || quotes.length === 0) {
    return null
  }

  // Take top 3 quotes (already sorted by like_count from query)
  const curatedQuotes = quotes.slice(0, 3)

  return (
    <section className="mb-8">
      <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
        Top {curatedQuotes.length} {topicName} Quotes
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {curatedQuotes.map((quote, index) => {
          const book = quote.books || {}
          const bookSlug = book.title && book.author ? slugifyBook(book.title, book.author) : null
          const authorSlug = book.author ? slugifyAuthor(book.author) : null

          return (
            <div
              key={quote.id}
              className="relative bg-gradient-to-br from-amber-50 to-orange-50 dark:from-gray-800 dark:to-gray-750 rounded-xl p-5 border border-amber-100 dark:border-amber-900/30 hover:shadow-md transition-shadow"
            >
              {/* Rank badge */}
              <div className="absolute -top-2 -left-2 w-8 h-8 bg-amber-600 text-white rounded-full flex items-center justify-center text-sm font-bold shadow-md">
                {index + 1}
              </div>

              {/* Quote content */}
              <blockquote className="text-gray-900 dark:text-white text-sm leading-relaxed mb-4 italic line-clamp-4">
                <Link
                  href={`/q/${quote.id}`}
                  className="hover:text-amber-700 dark:hover:text-amber-300 transition-colors"
                >
                  &ldquo;{quote.content}&rdquo;
                </Link>
              </blockquote>

              {/* Book & Author info with links */}
              <div className="text-xs text-gray-700 dark:text-gray-300">
                {bookSlug ? (
                  <Link
                    href={`/book/${bookSlug}`}
                    className="font-medium hover:text-amber-700 dark:hover:text-amber-300 hover:underline block truncate"
                  >
                    {book.title}
                  </Link>
                ) : (
                  <span className="font-medium block truncate">{book.title}</span>
                )}
                {authorSlug ? (
                  <Link
                    href={`/author/${authorSlug}`}
                    className="hover:text-amber-700 dark:hover:text-amber-300 hover:underline"
                  >
                    by {book.author}
                  </Link>
                ) : (
                  <span>by {book.author}</span>
                )}
              </div>

              {/* Like count */}
              {quote.like_count > 0 && (
                <div className="mt-3 flex items-center text-xs text-gray-400 dark:text-gray-500">
                  <svg className="w-3.5 h-3.5 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" />
                  </svg>
                  {quote.like_count} {quote.like_count === 1 ? 'like' : 'likes'}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
