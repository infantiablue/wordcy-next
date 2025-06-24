'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/auth-provider'
import Link from 'next/link'
import { OptimizedBookCover } from '@/components/optimized-masonry'

// Skeleton components for fast initial render
const QuoteSkeleton = () => (
  <div className="bg-white/90 backdrop-blur-sm rounded-lg p-3 md:p-4 shadow-sm animate-pulse">
    <div className="flex items-start space-x-2 md:space-x-3">
      <div className="w-15 h-22 md:w-20 md:h-30 bg-gray-300 rounded-lg flex-shrink-0"></div>
      <div className="flex-1 min-w-0">
        <div className="space-y-2">
          <div className="h-3 bg-gray-300 rounded w-full"></div>
          <div className="h-3 bg-gray-300 rounded w-4/5"></div>
          <div className="h-3 bg-gray-300 rounded w-3/5"></div>
        </div>
        <div className="mt-3 space-y-1">
          <div className="h-2 bg-gray-200 rounded w-1/3"></div>
          <div className="h-2 bg-gray-200 rounded w-2/5"></div>
        </div>
        <div className="flex items-center justify-between mt-2">
          <div className="h-5 bg-gray-200 rounded-full w-16"></div>
          <div className="h-3 w-3 bg-gray-200 rounded-full"></div>
        </div>
      </div>
    </div>
  </div>
)

const ProfileSkeleton = () => (
  <div className="bg-white/90 backdrop-blur-sm rounded-lg p-3 md:p-4 animate-pulse">
    <div className="flex items-center space-x-3 md:space-x-4">
      <div className="w-10 h-10 md:w-12 md:h-12 bg-gray-300 rounded-full flex-shrink-0"></div>
      <div className="min-w-0 flex-1">
        <div className="h-4 bg-gray-300 rounded w-24 mb-1"></div>
        <div className="h-3 bg-gray-200 rounded w-16 mb-1"></div>
        <div className="h-3 bg-gray-200 rounded w-20 mb-1"></div>
        <div className="h-2 bg-gray-200 rounded w-32"></div>
      </div>
    </div>
  </div>
)

// Fast-loading static content component
const StaticHeroContent = () => (
  <div className="mb-8 lg:mb-12 text-center px-2">
    <blockquote className="text-lg md:text-xl lg:text-2xl xl:text-3xl font-light text-white mb-4 lg:mb-6 leading-relaxed">
      &ldquo;A room without books is like a body without a soul.&rdquo;
    </blockquote>
    <div className="text-white/80">
      <div className="font-semibold text-sm md:text-base">Marcus Tullius Cicero</div>
      <div className="text-xs md:text-sm">Featured Quote</div>
      <div className="text-xs text-white/60 mt-1">
        Discover thousands of inspiring quotes
      </div>
    </div>
  </div>
)

// Lazy loaded quotes component
const DynamicQuotesSection = ({ onQuotesLoad }) => {
  const [sampleQuotes, setSampleQuotes] = useState([])
  const [quotesLoading, setQuotesLoading] = useState(true)

  useEffect(() => {
    const loadSampleQuotes = async () => {
      try {
        const response = await fetch('/api/quotes/public?limit=4')
        const data = await response.json()
        if (data.quotes && data.quotes.length > 0) {
          const quotes = data.quotes.map(quote => ({
            id: quote.id,
            content: quote.content,
            author: quote.book_author,
            book_title: quote.book_title,
            book_cover_url: quote.book_cover_url,
            username: quote.username,
            user_avatar: quote.user_avatar,
            category: 'Book Quote'
          }))
          setSampleQuotes(quotes)
          if (onQuotesLoad) onQuotesLoad(quotes)
        }
      } catch (error) {
        console.error('Error loading sample quotes:', error)
      } finally {
        setQuotesLoading(false)
      }
    }

    // Delay loading to prioritize critical content
    const timer = setTimeout(loadSampleQuotes, 100)
    return () => clearTimeout(timer)
  }, [onQuotesLoad])

  if (quotesLoading) {
    return (
      <div className="space-y-3 md:space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <QuoteSkeleton key={i} />
        ))}
      </div>
    )
  }

  if (sampleQuotes.length === 0) {
    return (
      <div className="text-center py-8 md:py-12">
        <div className="bg-white/90 backdrop-blur-sm rounded-lg p-4 md:p-8">
          <svg className="w-12 h-12 md:w-16 md:h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10m0 0V6a2 2 0 00-2-2H9a2 2 0 00-2 2v2m10 0v10a2 2 0 01-2 2H9a2 2 0 01-2-2V8m0 0V6a2 2 0 012-2h10a2 2 0 012 2v2" />
          </svg>
          <h3 className="text-base md:text-lg font-semibold text-gray-900 mb-2">
            No public quotes yet
          </h3>
          <p className="text-sm md:text-base text-gray-600 mb-4">
            Be the first to share your favorite book quotes!
          </p>
          <Link
            href="/auth/login"
            className="inline-block px-4 md:px-6 py-2 bg-blue-600 text-white text-sm md:text-base rounded-lg hover:bg-blue-700 transition-colors"
          >
            Start sharing quotes
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3 md:space-y-4">
      {sampleQuotes.map((quote) => (
        <div
          key={quote.id}
          className="bg-white/90 backdrop-blur-sm rounded-lg p-3 md:p-4 shadow-sm hover:bg-white/95 transition-all duration-200"
        >
          <div className="flex items-start space-x-2 md:space-x-3">
            <div className="flex-shrink-0">
              <OptimizedBookCover
                src={quote.book_cover_url}
                alt={quote.book_title}
                title={quote.book_title}
                author={quote.author}
                width={60}
                height={90}
              />
            </div>
            <div className="flex-1 min-w-0">
              <blockquote className="text-gray-800 text-xs md:text-sm italic mb-2 line-clamp-3">
                &ldquo;{quote.content}&rdquo;
              </blockquote>
              <div className="text-xs text-gray-600">
                <div className="font-medium">{quote.author}</div>
                <div className="truncate">{quote.book_title}</div>
                {quote.username && (
                  <Link 
                    href={`/u/${quote.username}`}
                    className="text-blue-600 hover:text-blue-700 hover:underline transition-colors duration-200"
                  >
                    by @{quote.username}
                  </Link>
                )}
              </div>
              <div className="flex items-center justify-between mt-2">
                <span className="inline-block px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                  {quote.category}
                </span>
                <button 
                  className="text-gray-400 hover:text-gray-600 p-1 transition-colors"
                  aria-label="More options"
                >
                  <svg className="w-3 h-3 md:w-4 md:h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M6 10a2 2 0 11-4 0 2 2 0 014 0zM12 10a2 2 0 11-4 0 2 2 0 014 0zM16 12a2 2 0 100-4 2 2 0 000 4z" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

// Lazy loaded profile section
const DynamicProfileSection = ({ quotes }) => {
  if (!quotes || quotes.length === 0) {
    return <ProfileSkeleton />
  }

  const firstQuote = quotes[0]
  return (
    <Link 
      href={`/u/${firstQuote.username || 'user'}`}
      className="block bg-white/90 backdrop-blur-sm rounded-lg p-3 md:p-4 hover:bg-white hover:shadow-md transition-all duration-200 group"
    >
      <div className="flex items-center space-x-3 md:space-x-4">
        <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0 group-hover:scale-105 transition-transform duration-200">
          {firstQuote.user_avatar ? (
            <img
              src={firstQuote.user_avatar}
              alt={firstQuote.username}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <span className="text-white font-bold text-sm md:text-lg">
              {firstQuote.username?.charAt(0).toUpperCase() || 'U'}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-gray-900 text-sm md:text-base group-hover:text-blue-600 transition-colors duration-200">
            {firstQuote.username || 'User'}
          </h3>
          <p className="text-xs md:text-sm text-gray-600">{quotes.length} quotes</p>
          <p className="text-xs md:text-sm text-gray-600">
            {new Set(quotes.map(q => q.author)).size} authors
          </p>
          <p className="text-xs text-blue-600 truncate group-hover:text-blue-700 transition-colors duration-200">
            wordcy.com/u/{firstQuote.username || 'user'}
          </p>
        </div>
      </div>
    </Link>
  )
}

export default function OptimizedHome() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [loadedQuotes, setLoadedQuotes] = useState([])

  useEffect(() => {
    if (!loading && user) {
      router.push('/dashboard')
    }
  }, [user, loading, router])

  // Show minimal loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-white"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Optimized CSS-only background - no external images */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900">
        {/* Subtle pattern overlay */}
        <div className="absolute inset-0 opacity-10">
          <div 
            className="w-full h-full"
            style={{
              backgroundImage: `radial-gradient(circle at 25% 25%, white 2px, transparent 2px),
                               radial-gradient(circle at 75% 75%, white 1px, transparent 1px)`,
              backgroundSize: '50px 50px, 30px 30px'
            }}
          />
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex flex-col lg:flex-row">
        {/* Left Side - Sample Quotes Collection */}
        <div className="w-full lg:w-1/2 p-4 md:p-6 lg:p-8 flex flex-col">
          {/* Header with Profile */}
          <div className="mb-6 lg:mb-8">
            <h1 className="text-xl md:text-2xl lg:text-3xl font-bold text-white mb-4">
              Your favorite quotes collection
            </h1>
            
            {/* Dynamic Profile Section */}
            <Suspense fallback={<ProfileSkeleton />}>
              <DynamicProfileSection quotes={loadedQuotes} />
            </Suspense>
          </div>

          {/* Sample Quotes Grid - Lazy loaded */}
          <div className="flex-1 max-h-96 lg:max-h-none overflow-y-auto lg:overflow-visible">
            <Suspense fallback={
              <div className="space-y-3 md:space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <QuoteSkeleton key={i} />
                ))}
              </div>
            }>
              <DynamicQuotesSection onQuotesLoad={setLoadedQuotes} />
            </Suspense>
          </div>
        </div>

        {/* Right Side - Hero Quote and Sign-in */}
        <div className="w-full lg:w-1/2 p-4 md:p-6 lg:p-8 flex flex-col justify-center min-h-96 lg:min-h-screen">
          {/* Static Hero Content - renders immediately */}
          <StaticHeroContent />

          {/* Call to Action */}
          <div className="text-center px-4">
            <h2 className="text-xl md:text-2xl font-bold text-white mb-3 md:mb-4">
              Save memorable quotes
            </h2>
            <p className="text-white/90 mb-6 md:mb-8 text-sm md:text-base">
              and discover inspiring ones from your favorite books
            </p>
            
            {/* Optimized Sign-in Buttons */}
            <div className="space-y-3 max-w-xs md:max-w-sm mx-auto">
              <Link
                href="/auth/login"
                className="w-full bg-white text-gray-900 py-2.5 md:py-3 px-4 md:px-6 rounded-lg font-medium hover:bg-gray-100 transition-colors flex items-center justify-center space-x-2 text-sm md:text-base shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
              >
                <svg className="w-4 h-4 md:w-5 md:h-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                <span>Sign in with Google</span>
              </Link>
              
              <Link
                href="/auth/login"
                className="w-full bg-blue-600 text-white py-2.5 md:py-3 px-4 md:px-6 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2 text-sm md:text-base shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
              >
                <svg className="w-4 h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                </svg>
                <span>Sign in with email</span>
              </Link>
            </div>

            {/* Additional CTA */}
            <div className="mt-6 pt-6 border-t border-white/20">
              <Link
                href="/explore"
                className="text-white/80 hover:text-white text-sm transition-colors duration-200 underline"
              >
                Explore public quotes without signing in →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}