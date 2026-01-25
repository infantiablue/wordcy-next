import Link from 'next/link'
import { redirect } from 'next/navigation'
import { unstable_cache } from 'next/cache'
import { OptimizedBookCover } from '@/components/optimized-masonry'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { shuffleArray } from '@/lib/utils'
import { HeroQuotePreview } from '@/components/landing/hero-quote-preview'
import { ZenModePreview } from '@/components/landing/zen-mode-preview'
import { TrendingTopics } from '@/components/trending-topics'
import { getTopTopics } from '@/lib/queries/topics'

export const metadata = {
  title: 'Wordcy - Keep the Words That Shape You',
  description: 'Save, organize, and rediscover your favorite book quotes. Immersive Zen Mode, smart duplicate detection, and beautiful typography.',
  openGraph: {
    title: 'Wordcy - Keep the Words That Shape You',
    description: 'Capture passages that move you. Never lose a great idea again.',
  },
}

// CACHING STRATEGY:
// - dynamic = 'force-dynamic': Required for fresh auth check on every request
// - unstable_cache: Caches the quotes DATABASE QUERY for 1 hour to reduce DB load
export const dynamic = 'force-dynamic'

// Cache trending topics for 1 hour
const getCachedTrendingTopics = unstable_cache(
  async () => {
    const supabase = createServiceClient()
    return getTopTopics(supabase, 8)
  },
  ['landing-page-topics'],
  { revalidate: 3600, tags: ['landing-topics'] }
)

// Cache the raw quotes data for 1 hour (3600 seconds)
const getCachedQuotesData = unstable_cache(
  async () => {
    try {
      const supabase = createServiceClient()

      const { data: quotes, error: quotesError } = await supabase
        .from('quotes')
        .select(`
          id,
          content,
          page_number,
          created_at,
          user_id,
          book_id,
          books!inner (
            id,
            title,
            author,
            cover_url,
            thumbnail_url
          )
        `)
        .eq('is_public', true)
        .order('created_at', { ascending: false })
        .limit(500)

      if (quotesError) {
        console.error('[Landing Page] Quotes query error:', quotesError.message)
        return { quotes: [], profiles: [] }
      }

      if (!quotes || quotes.length === 0) {
        console.warn('[Landing Page] No public quotes found')
        return { quotes: [], profiles: [] }
      }

      const userIds = [...new Set(quotes.map(q => q.user_id).filter(Boolean))]
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, username, avatar_url')
        .in('id', userIds)

      if (profilesError) {
        console.error('[Landing Page] Profiles query error:', profilesError.message)
      }

      return { quotes, profiles: profiles || [] }
    } catch (error) {
      console.error('[Landing Page] Failed to fetch quotes:', error.message)
      return { quotes: [], profiles: [] }
    }
  },
  ['landing-page-quotes'],
  { revalidate: 3600, tags: ['landing-quotes'] }
)

async function getPublicQuotesForLanding(heroCount = 5, communityCount = 3) {
  const { quotes, profiles } = await getCachedQuotesData()

  if (quotes.length === 0) return { heroQuotes: [], communityQuotes: [] }

  const profilesMap = new Map(profiles.map(p => [p.id, p]))

  // Group quotes by book_id
  const quotesByBook = new Map()
  for (const quote of quotes) {
    const bookId = quote.book_id
    if (!quotesByBook.has(bookId)) {
      quotesByBook.set(bookId, [])
    }
    quotesByBook.get(bookId).push(quote)
  }

  // Randomly select one quote from each book
  const selectedQuotes = []
  const bookIds = Array.from(quotesByBook.keys())
  const totalNeeded = heroCount + communityCount

  // Shuffle book IDs for random selection
  const shuffledBookIds = shuffleArray(bookIds)

  for (const bookId of shuffledBookIds) {
    if (selectedQuotes.length >= totalNeeded) break
    const bookQuotes = quotesByBook.get(bookId)
    const randomQuote = bookQuotes[Math.floor(Math.random() * bookQuotes.length)]
    selectedQuotes.push(randomQuote)
  }

  const formattedQuotes = selectedQuotes.map(q => ({
    id: q.id,
    content: q.content,
    author: q.books.author,
    book_title: q.books.title,
    book_cover_url: q.books.cover_url || q.books.thumbnail_url,
    username: profilesMap.get(q.user_id)?.username || null,
  }))

  return {
    heroQuotes: formattedQuotes.slice(0, heroCount),
    communityQuotes: formattedQuotes.slice(heroCount, heroCount + communityCount),
  }
}

// Feature card data
const features = [
  {
    icon: (
      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    ),
    title: 'Zen Mode',
    description: 'Auto-play quotes with beautiful backgrounds and ambient music',
  },
  {
    icon: (
      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
      </svg>
    ),
    title: 'Smart Collections',
    description: 'Tag, search, and rediscover quotes instantly',
  },
  {
    icon: (
      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
    title: 'No Duplicates',
    description: 'AI detects similar quotes before you save them twice',
  },
  {
    icon: (
      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    ),
    title: 'Public Profile',
    description: 'Share your collection with a customizable public page',
  },
]

export default async function Home() {
  // Server-side auth check and redirect
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    redirect('/dashboard')
  }

  const { heroQuotes, communityQuotes } = await getPublicQuotesForLanding(5, 3)
  const trendingTopics = await getCachedTrendingTopics()

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "Wordcy",
    "url": "https://wordcy.com",
    "description": "Save and organize your favorite book quotes",
    "potentialAction": {
      "@type": "SearchAction",
      "target": "https://wordcy.com/explore?search={search_term}",
      "query-input": "required name=search_term"
    }
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="min-h-screen">
      {/* Hero Section */}
      <section className="py-16 md:py-24 px-4">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 dark:text-white mb-6">
            Keep the Words{' '}
            <span className="bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">
              That Shape You
            </span>
          </h1>
          <p className="text-lg md:text-xl text-gray-700 dark:text-gray-300 mb-8 max-w-2xl mx-auto">
            Capture passages that move you. Never lose a great idea again.
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-4">
            <Link
              href="/auth/signup"
              className="px-8 py-4 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-xl font-semibold text-lg hover:from-amber-700 hover:to-orange-700 transition-all shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 hover:scale-105"
            >
              Get Started Free
            </Link>
            <Link
              href="/zen"
              className="px-8 py-4 border-2 border-amber-600 text-amber-700 dark:text-amber-300 rounded-xl font-semibold text-lg hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-all"
            >
              Try Zen Mode
            </Link>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-12">
            No credit card required
          </p>

          {/* Hero Quote Preview */}
          {heroQuotes.length > 0 && (
            <div className="max-w-2xl mx-auto">
              <HeroQuotePreview quotes={heroQuotes} />
            </div>
          )}
        </div>
      </section>

      {/* Feature Cards Section */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white text-center mb-12">
            Why Readers Love Wordcy
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div
                key={index}
                className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl p-6 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border border-gray-100 dark:border-gray-700"
              >
                <div className="w-14 h-14 bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 rounded-xl flex items-center justify-center text-amber-700 dark:text-amber-300 mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trending Topics Section */}
      {trendingTopics.length > 0 && (
        <section className="py-16 px-4">
          <div className="max-w-6xl mx-auto">
            <TrendingTopics
              topics={trendingTopics}
              title="Explore by Topic"
              className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100 dark:border-gray-700"
            />
          </div>
        </section>
      )}

      {/* Zen Mode Showcase Section */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="bg-gray-900 rounded-3xl overflow-hidden shadow-2xl">
            <div className="grid md:grid-cols-2 gap-0">
              {/* Left: Live Zen Mode Preview */}
              <div className="relative aspect-video md:aspect-auto md:min-h-[400px]">
                <ZenModePreview quotes={heroQuotes} />
              </div>

              {/* Right: Description */}
              <div className="p-8 md:p-12 flex flex-col justify-center">
                <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
                  Experience Zen Mode
                </h2>
                <p className="text-gray-300 mb-6">
                  Lose yourself in quotes with our distraction-free, immersive reader.
                </p>
                <ul className="space-y-3 mb-8">
                  {[
                    'Auto-play with configurable intervals',
                    'Beautiful gradient & photo backgrounds',
                    'Ambient audio for focus',
                    'Keyboard shortcuts for power users',
                  ].map((item, index) => (
                    <li key={index} className="flex items-center text-gray-300">
                      <svg className="w-5 h-5 text-amber-500 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      {item}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/zen"
                  className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-xl font-semibold hover:from-amber-700 hover:to-orange-700 transition-all shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 w-fit"
                >
                  Enter Zen Mode
                  <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Community Quotes Section */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white text-center mb-4">
            See What Others Are Saving
          </h2>
          <p className="text-gray-700 dark:text-gray-300 text-center mb-12 max-w-2xl mx-auto">
            Join thousands of readers sharing their favorite passages
          </p>

          {communityQuotes.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {communityQuotes.map((quote) => (
                  <div
                    key={quote.id}
                    className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl p-6 shadow-sm hover:shadow-lg transition-all duration-300 border border-gray-100 dark:border-gray-700"
                  >
                    <div className="flex items-start gap-4 mb-4">
                      <OptimizedBookCover
                        src={quote.book_cover_url}
                        alt={quote.book_title}
                        title={quote.book_title}
                        author={quote.author}
                        width={60}
                        height={90}
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-gray-900 dark:text-white text-sm truncate">
                          {quote.book_title}
                        </h4>
                        <p className="text-gray-700 dark:text-gray-300 text-xs">
                          {quote.author}
                        </p>
                      </div>
                    </div>
                    <blockquote className="text-gray-700 dark:text-gray-300 text-sm italic line-clamp-4">
                      &ldquo;{quote.content}&rdquo;
                    </blockquote>
                    {quote.username && (
                      <p className="mt-3 text-xs text-gray-700 dark:text-gray-300">
                        Saved by{' '}
                        <Link href={`/u/${quote.username}`} className="text-amber-700 dark:text-amber-300 hover:underline">
                          @{quote.username}
                        </Link>
                      </p>
                    )}
                  </div>
                ))}
              </div>
              <div className="text-center">
                <Link
                  href="/explore"
                  className="inline-flex items-center text-amber-700 dark:text-amber-300 font-medium hover:text-amber-800 dark:hover:text-amber-200 transition-colors"
                >
                  Explore More Quotes
                  <svg className="w-5 h-5 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
              </div>
            </>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-700 dark:text-gray-300">
                Be the first to share your favorite quotes!
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="py-16 px-4 mb-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-gray-800 dark:to-gray-800 rounded-3xl p-8 md:p-12 text-center border border-amber-100 dark:border-gray-700">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-4">
              Start Your Quote Collection Today
            </h2>
            <p className="text-gray-700 dark:text-gray-300 mb-8 max-w-xl mx-auto">
              Join readers who save and share their favorite quotes. Free forever.
            </p>
            <Link
              href="/auth/signup"
              className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-xl font-semibold text-lg hover:from-amber-700 hover:to-orange-700 transition-all shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 hover:scale-105"
            >
              Create Free Account
              <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Link>
          </div>
        </div>
      </section>
    </div>
    </>
  )
}
