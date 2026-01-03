import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { getBookCoverUrl } from '@/lib/utils'
import Link from 'next/link'

/**
 * Fetch quote data with book and user profile info
 * Checks both quotes table (user quotes) and crawled_quotes table
 * For user quotes: only returns public quotes (is_public = true)
 * Wrapped with cache() to dedupe calls across generateMetadata and page render
 */
const getQuote = cache(async (id) => {
  const supabase = await createClient()

  // Try user quotes first
  const { data: userQuote } = await supabase
    .from('quotes')
    .select(`
      *,
      books (id, title, author, cover_url, thumbnail_url)
    `)
    .eq('id', id)
    .eq('is_public', true)
    .single()

  if (userQuote) {
    // Fetch profile separately (no FK relationship)
    const { data: profile } = await supabase
      .from('profiles')
      .select('username, avatar_url')
      .eq('id', userQuote.user_id)
      .single()

    return { ...userQuote, profiles: profile, source: 'quotes' }
  }

  // Try crawled quotes
  const { data: crawledQuote } = await supabase
    .from('crawled_quotes')
    .select('*')
    .eq('id', id)
    .single()

  if (crawledQuote) {
    return {
      ...crawledQuote,
      books: {
        id: null,
        title: crawledQuote.book_title,
        author: crawledQuote.author,
        cover_url: crawledQuote.book_cover_url,
        thumbnail_url: crawledQuote.book_cover_url,
      },
      source: 'crawled_quotes'
    }
  }

  return null
})

/**
 * Generate dynamic metadata for OG tags and SEO
 */
export async function generateMetadata({ params }) {
  const { id } = await params
  const quote = await getQuote(id)

  if (!quote) {
    return { title: 'Quote not found' }
  }

  const truncatedQuote = quote.content.length > 100
    ? quote.content.substring(0, 97) + '...'
    : quote.content

  return {
    title: `"${truncatedQuote}" - ${quote.books.author}`,
    description: `From "${quote.books.title}" by ${quote.books.author}`,
    openGraph: {
      type: 'article',
      title: `"${truncatedQuote}"`,
      description: `From "${quote.books.title}" by ${quote.books.author} | wordcy.com`,
      images: [{
        url: `/api/og/quote?id=${id}`,
        width: 1200,
        height: 675,
        alt: quote.books.title,
      }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `"${truncatedQuote}"`,
      description: `From "${quote.books.title}" by ${quote.books.author}`,
      images: [`/api/og/quote?id=${id}`],
    },
  }
}

/**
 * Quote detail page - displays a single public quote
 */
export default async function QuoteDetailPage({ params }) {
  const { id } = await params
  const quote = await getQuote(id)

  if (!quote) {
    notFound()
  }

  const coverUrl = getBookCoverUrl(quote.books)

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="max-w-2xl w-full">
        {/* Quote Card */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 md:p-12">
          {/* Book Cover */}
          <div className="flex justify-center mb-8">
            {coverUrl ? (
              <img
                src={coverUrl}
                alt={quote.books.title}
                className="w-24 h-36 object-cover rounded-lg shadow-lg"
              />
            ) : (
              <div className="w-24 h-36 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-3xl">📖</span>
              </div>
            )}
          </div>

          {/* Quote Content */}
          <blockquote className="text-xl md:text-2xl font-serif italic text-gray-800 dark:text-gray-100 text-center leading-relaxed mb-8">
            &ldquo;{quote.content}&rdquo;
          </blockquote>

          {/* Attribution */}
          <div className="text-center">
            <p className="text-lg font-semibold text-gray-700 dark:text-gray-300">
              — {quote.books.author}
            </p>
            <p className="text-gray-500 dark:text-gray-400 italic">
              {quote.books.title}
            </p>
          </div>

          {/* Footer - different content based on quote source */}
          {quote.source === 'quotes' && quote.profiles?.username ? (
            <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Shared by{' '}
                <Link
                  href={`/u/${quote.profiles.username}`}
                  className="text-blue-600 dark:text-blue-400 hover:underline"
                >
                  @{quote.profiles.username}
                </Link>
              </p>
            </div>
          ) : quote.source === 'crawled_quotes' ? (
            <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                From the Wordcy library
              </p>
            </div>
          ) : null}
        </div>

        {/* CTA */}
        <div className="text-center mt-8">
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            {quote.source === 'crawled_quotes'
              ? 'Love this quote? Save it to your collection'
              : 'Collect your favorite quotes'}
          </p>
          <Link
            href={quote.source === 'crawled_quotes' ? '/explore' : '/'}
            className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            {quote.source === 'crawled_quotes' ? 'Explore More Quotes' : 'Explore Wordcy'}
          </Link>
        </div>
      </div>
    </div>
  )
}
