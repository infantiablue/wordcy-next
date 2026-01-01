import Link from 'next/link'
import { redirect } from 'next/navigation'
import { OptimizedBookCover } from '@/components/optimized-masonry'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'

// Force dynamic rendering to ensure fresh session check on every request
// Without this, Vercel may cache the page and show stale auth state
export const dynamic = 'force-dynamic'

async function getPublicQuotes() {
  const supabase = createServiceClient()
  const limit = 5

  let { data: quotes } = await supabase
    .from('quotes')
    .select(`
      id,
      content,
      page_number,
      created_at,
      user_id,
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
    .limit(limit)

  quotes = quotes || []
  if (quotes.length === 0) return []

  const userIds = [...new Set(quotes.map(q => q.user_id))]
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, username, avatar_url')
    .in('id', userIds)
  const profilesMap = new Map((profiles || []).map(p => [p.id, p]))

  return quotes.map(q => ({
    id: q.id,
    content: q.content,
    author: q.books.author,
    book_title: q.books.title,
    book_cover_url: q.books.cover_url || q.books.thumbnail_url,
    username: profilesMap.get(q.user_id)?.username || null,
  }))
}

const StaticHeroContent = () => (
  <div className="mb-8 lg:mb-12 text-center px-2">
    <blockquote className="text-lg md:text-xl lg:text-2xl xl:text-3xl font-light text-white mb-4 lg:mb-6 leading-relaxed">
      &ldquo;A room without books is like a body without a soul.&rdquo;
    </blockquote>
    <div className="text-white/80">
      <div className="font-semibold text-sm md:text-base">Marcus Tullius Cicero</div>
      <div className="text-xs md:text-sm">Featured Quote</div>
      <div className="text-xs text-white/60 mt-1">Discover thousands of inspiring quotes</div>
    </div>
  </div>
)

export default async function Home() {
  // Server-side auth check and redirect
  // IMPORTANT: Use getUser() not getSession() - getUser() validates the JWT
  // getSession() only reads cookies without validation and can return stale data
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    redirect('/dashboard')
  }

  const sampleQuotes = await getPublicQuotes()

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900">
        <div className="absolute inset-0 opacity-10">
          <div
            className="w-full h-full"
            style={{
              backgroundImage:
                'radial-gradient(circle at 25% 25%, white 2px, transparent 2px), radial-gradient(circle at 75% 75%, white 1px, transparent 1px)',
              backgroundSize: '50px 50px, 30px 30px',
            }}
          />
        </div>
      </div>

      <div className="relative z-10 min-h-screen flex flex-col lg:flex-row">
        <div className="w-full lg:w-1/2 p-4 md:p-6 lg:p-8 flex flex-col">
          <div className="mb-6 lg:mb-8">
            <h1 className="text-xl md:text-2xl lg:text-3xl font-bold text-white mb-4">Discover inspiring quotes</h1>
            <p className="text-white/80 text-sm md:text-base">Explore random quotes from our community&apos;s favorite books</p>
          </div>

          <div className="flex-1 max-h-96 lg:max-h-none overflow-y-auto lg:overflow-visible">
            {sampleQuotes.length === 0 ? (
              <div className="text-center py-8 md:py-12">
                <div className="bg-white/90 backdrop-blur-sm rounded-lg p-4 md:p-8">
                  <svg className="w-12 h-12 md:w-16 md:h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10m0 0V6a2 2 0 00-2-2H9a2 2 0 00-2 2v2m10 0v10a2 2 0 01-2 2H9a2 2 0 01-2-2V8m0 0V6a2 2 0 012-2h10a2 2 0 012 2v2" />
                  </svg>
                  <h3 className="text-base md:text-lg font-semibold text-gray-900 mb-2">No public quotes yet</h3>
                  <p className="text-sm md:text-base text-gray-600 mb-4">Be the first to share your favorite book quotes!</p>
                  <Link href="/auth/login" className="inline-block px-4 md:px-6 py-2 bg-blue-600 text-white text-sm md:text-base rounded-lg hover:bg-blue-700 transition-colors">
                    Start sharing quotes
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-3 md:space-y-4">
                {sampleQuotes.map((quote) => (
                  <div key={quote.id} className="bg-white/90 backdrop-blur-sm rounded-lg p-3 md:p-4 shadow-sm hover:bg-white/95 transition-all duration-200">
                    <div className="flex items-start space-x-2 md:space-x-3">
                      <div className="flex-shrink-0">
                        <OptimizedBookCover src={quote.book_cover_url} alt={quote.book_title} title={quote.book_title} author={quote.author} width={60} height={90} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <blockquote className="text-gray-800 text-xs md:text-sm italic mb-2 line-clamp-3">&ldquo;{quote.content}&rdquo;</blockquote>
                        <div className="text-xs text-gray-600">
                          <div className="font-medium">{quote.author}</div>
                          <div className="truncate">{quote.book_title}</div>
                          {quote.username && (
                            <Link href={`/u/${quote.username}`} className="text-blue-600 hover:text-blue-700 hover:underline transition-colors duration-200">
                              by @{quote.username}
                            </Link>
                          )}
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <span className="inline-block px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">Book Quote</span>
                          <span className="text-gray-300">•</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="w-full lg:w-1/2 p-4 md:p-6 lg:p-8 flex flex-col justify-center min-h-96 lg:min-h-screen">
          <StaticHeroContent />
          <div className="text-center px-4">
            <h2 className="text-xl md:text-2xl font-bold text-white mb-3 md:mb-4">Save memorable quotes</h2>
            <p className="text-white/90 mb-6 md:mb-8 text-sm md:text-base">and discover inspiring ones from your favorite books</p>
            <div className="max-w-xs md:max-w-sm mx-auto">
              <Link href="/auth/login" className="w-full bg-white text-gray-900 py-3 md:py-4 px-6 md:px-8 rounded-lg font-semibold hover:bg-gray-100 transition-colors flex items-center justify-center space-x-2 text-base md:text-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200">
                <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                </svg>
                <span>Sign In</span>
              </Link>
            </div>
            <div className="mt-6 pt-6 border-t border-white/20">
              <Link href="/explore" className="text-white/80 hover:text-white text-sm transition-colors duration-200 underline">
                Explore public quotes without signing in →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
