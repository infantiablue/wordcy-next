import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { BASE_URL } from '@/lib/constants'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { getWordCount, getFontClass, isSupabaseImage } from '@/lib/utils'
import ShareButton from '@/components/share-button'
import { LikeButton } from '@/components/like-button'
import { SaveButton } from '@/components/save-button'

/**
 * Fetch user profile and public quotes
 * Wrapped with cache() to dedupe calls across generateMetadata and page render
 */
const getProfileData = cache(async (username) => {
  const supabase = await createClient()

  // Fetch user profile by username (select only needed columns for performance)
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, username, avatar_url, display_font, updated_at')
    .eq('username', username)
    .single()

  if (profileError || !profile) {
    return null
  }

  // Fetch public quotes with book information
  const { data: quotes } = await supabase
    .from('quotes')
    .select(`
      *,
      books (
        id,
        title,
        author,
        cover_url,
        thumbnail_url
      )
    `)
    .eq('user_id', profile.id)
    .eq('is_public', true)
    .order('created_at', { ascending: false })

  // Calculate stats
  const uniqueBooks = new Set(quotes?.map(quote => quote.book_id) || [])
  const stats = {
    books: uniqueBooks.size,
    quotes: quotes?.length || 0
  }

  return { profile, quotes: quotes || [], stats }
})

/**
 * Generate dynamic metadata for SEO
 */
export async function generateMetadata({ params }) {
  const { username } = await params
  const data = await getProfileData(username)

  if (!data) {
    return { title: 'Profile Not Found' }
  }

  return {
    title: `@${data.profile.username} - Wordcy`,
    description: `View ${data.stats.quotes} public quotes from @${data.profile.username} on Wordcy`,
    alternates: {
      canonical: `${BASE_URL}/u/${data.profile.username}`,
    },
    openGraph: {
      title: `@${data.profile.username} on Wordcy`,
      description: `${data.stats.quotes} quotes from ${data.stats.books} books`,
      type: 'profile',
      url: `${BASE_URL}/u/${data.profile.username}`,
    },
    twitter: {
      card: 'summary',
      title: `@${data.profile.username} on Wordcy`,
      description: `${data.stats.quotes} quotes from ${data.stats.books} books`,
    },
  }
}

export default async function PublicProfilePage({ params }) {
  const { username } = await params
  const data = await getProfileData(username)

  if (!data) {
    notFound()
  }

  const { profile, quotes, stats } = data

  // JSON-LD structured data for rich snippets
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    mainEntity: {
      "@type": "Person",
      name: profile.username,
      url: `${BASE_URL}/u/${profile.username}`,
      ...(profile.avatar_url && { image: profile.avatar_url }),
    },
    name: `@${profile.username} on Wordcy`,
    description: `${stats.quotes} quotes from ${stats.books} books`,
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="flex flex-col md:flex-row items-center gap-6">
              {/* Avatar */}
              <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-700 flex-shrink-0">
                {profile.avatar_url ? (
                  <Image
                    src={profile.avatar_url}
                    alt={profile.username}
                    width={96}
                    height={96}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400">
                    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
              </div>

              {/* Profile Info */}
              <div className="text-center md:text-left">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                  @{profile.username}
                </h1>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Quote enthusiast on Wordcy
                </p>

                {/* Stats */}
                <div className="flex flex-wrap gap-6 justify-center md:justify-start">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                      {stats.quotes}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {stats.quotes === 1 ? 'Quote' : 'Quotes'}
                    </div>
                  </div>

                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                      {stats.books}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {stats.books === 1 ? 'Book' : 'Books'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CSS Masonry Grid */}
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {quotes.length > 0 ? (
            <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
              {quotes.map((quote) => (
                <div
                  key={quote.id}
                  className="break-inside-avoid mb-6 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-all duration-300 hover:scale-[1.02]"
                >
                  {/* Book Cover Header */}
                  {quote.books?.thumbnail_url ? (
                    <div className="relative h-32 bg-gradient-to-r from-amber-200 to-orange-100">
                      <div className="absolute bottom-0 left-4">
                        {isSupabaseImage(quote.books.thumbnail_url) ? (
                          <Image
                            src={quote.books.thumbnail_url}
                            alt={quote.books.title || 'Book cover'}
                            width={80}
                            height={120}
                            className="shadow-lg rounded object-cover"
                          />
                        ) : (
                          <img
                            src={quote.books.thumbnail_url}
                            alt={quote.books.title || 'Book cover'}
                            className="w-20 h-30 shadow-lg rounded object-cover"
                            style={{ width: '80px', height: '120px' }}
                          />
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="relative h-32 bg-gradient-to-r from-amber-200 to-orange-100">
                      <div className="absolute bottom-0 left-4">
                        <div className="w-20 h-30 bg-gradient-to-br from-amber-300 via-amber-200 to-orange-100 text-gray-800 rounded-lg shadow-lg flex items-center justify-center text-xs font-bold" style={{ width: '80px', height: '120px' }}>
                          <div className="text-center">
                            <div>BOOK</div>
                            <div className="text-[10px] opacity-75">{quote.books?.title?.slice(0, 10) || 'Quote'}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="p-6">
                    {/* Quote Content */}
                    <blockquote
                      className={`text-gray-900 dark:text-white mb-4 text-lg leading-relaxed italic ${getFontClass(profile.display_font)}`}
                    >
                      &ldquo;{quote.content}&rdquo;
                    </blockquote>

                    {/* Book Info */}
                    <div className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                      <div className="font-medium">{quote.books?.title}</div>
                      <div>by {quote.books?.author}</div>
                    </div>

                    {/* Metadata Footer - Two-Row Design */}
                    <div className="border-t border-gray-100 dark:border-gray-700 pt-3 mt-4">
                      {/* Row 1: Engagement Metrics + Share + Contextual Info */}
                      <div className="flex items-center justify-between">
                        {/* Left: Like + Save count + Share + Save button */}
                        <div className="flex items-center gap-3">
                          <LikeButton
                            quoteId={quote.id}
                            initialCount={quote.like_count || 0}
                            initialLiked={false}
                            size="sm"
                          />
                          {/* Save button - unified icon + count */}
                          <SaveButton
                            quoteId={quote.id}
                            initialCount={quote.save_count || 0}
                            size="sm"
                          />
                          {/* Share button */}
                          <ShareButton
                            quote={quote}
                            book={quote.books}
                            quoteId={quote.id}
                            size="sm"
                          />
                        </div>
                        {/* Right: Word count, page */}
                        <div className="flex items-center gap-2 text-xs text-gray-400 dark:text-gray-500">
                          <span>{getWordCount(quote.content)}w</span>
                          {quote.page_number && (
                            <>
                              <span className="text-gray-300 dark:text-gray-600">•</span>
                              <span>p.{quote.page_number}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <svg
                className="mx-auto h-12 w-12 text-gray-400 mb-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No public quotes yet
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                @{profile.username} hasn&apos;t shared any public quotes yet.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 mt-16">
        <div className="container mx-auto px-4 py-6">
          <div className="text-center">
            <p className="text-gray-600 dark:text-gray-400">
              Powered by{' '}
              <Link
                href="/"
                className="text-amber-600 dark:text-amber-400 hover:underline font-medium"
              >
                Wordcy
              </Link>
              {' '}— Save and share your favorite book quotes
            </p>
          </div>
        </div>
      </div>
      </div>
    </>
  )
}
