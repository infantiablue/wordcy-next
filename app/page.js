'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/auth-provider'
import Link from 'next/link'
import Image from 'next/image'

const DefaultBookCover = ({ title, author, width = 60, height = 90 }) => (
  <div 
    className="flex flex-col justify-between p-1.5 md:p-2 bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 text-white rounded-lg shadow-lg relative overflow-hidden"
    style={{ width, height, minWidth: width, minHeight: height }}
  >
    <div className="absolute inset-0 opacity-10">
      <div className="absolute top-1.5 left-1.5 md:top-2 md:left-2 w-1.5 h-1.5 md:w-2 md:h-2 border border-white rounded-full"></div>
      <div className="absolute top-2 right-1.5 md:top-3 md:right-2 w-1 h-1 md:w-1.5 md:h-1.5 border border-white rotate-45"></div>
      <div className="absolute bottom-3 left-1.5 md:bottom-4 md:left-2 w-1 h-1 md:w-1.5 md:h-1.5 border border-white"></div>
      <div className="absolute bottom-1.5 right-1.5 md:bottom-2 md:right-2 w-0.5 h-0.5 md:w-1 md:h-1 bg-white rounded-full"></div>
    </div>
    
    <div className="relative z-10">
      <div className="text-[6px] md:text-[8px] font-medium opacity-75 mb-0.5 md:mb-1">BOOK</div>
      <h3 className="text-[7px] md:text-[9px] font-bold leading-tight line-clamp-3">
        {title || 'Book Title'}
      </h3>
    </div>
    
    <div className="relative z-10">
      <div className="text-[5px] md:text-[7px] opacity-75 mb-0.5 md:mb-1">by</div>
      <div className="text-[6px] md:text-[8px] font-medium line-clamp-2">
        {author || 'Author Name'}
      </div>
    </div>
  </div>
)

export default function Home() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [randomQuote, setRandomQuote] = useState(null)
  const [sampleQuotes, setSampleQuotes] = useState([])
  const [quotesLoading, setQuotesLoading] = useState(true)

  useEffect(() => {
    if (!loading && user) {
      router.push('/dashboard')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (!user) {
      loadRandomQuote()
      loadSampleQuotes()
    }
  }, [user])

  const loadRandomQuote = async () => {
    try {
      const response = await fetch('/api/quotes/public?random=true&limit=1')
      const data = await response.json()
      if (data.quotes && data.quotes.length > 0) {
        const quote = data.quotes[0]
        setRandomQuote({
          id: quote.id,
          content: quote.content,
          author: quote.book_author,
          book_title: quote.book_title,
          username: quote.username,
          user_avatar: quote.user_avatar
        })
      }
    } catch (error) {
      console.error('Error loading random quote:', error)
    }
  }

  const loadSampleQuotes = async () => {
    setQuotesLoading(true)
    try {
      const response = await fetch('/api/quotes/public?limit=4')
      const data = await response.json()
      if (data.quotes && data.quotes.length > 0) {
        setSampleQuotes(data.quotes.map(quote => ({
          id: quote.id,
          content: quote.content,
          author: quote.book_author,
          book_title: quote.book_title,
          book_cover_url: quote.book_cover_url,
          username: quote.username,
          user_avatar: quote.user_avatar,
          category: 'Book Quote'
        })))
      }
    } catch (error) {
      console.error('Error loading sample quotes:', error)
    } finally {
      setQuotesLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600 dark:border-blue-400"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Hero Background Image */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: "url('https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=800&fit=crop')"
        }}
      >
        <div className="absolute inset-0 bg-black/40"></div>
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
            
            {/* User Profile - Show first user if quotes exist */}
            {sampleQuotes.length > 0 && (
              <Link 
                href={`/u/${sampleQuotes[0].username || 'user'}`}
                className="flex items-center space-x-3 md:space-x-4 bg-white/90 backdrop-blur-sm rounded-lg p-3 md:p-4 hover:bg-white hover:shadow-md transition-all duration-200 group"
              >
                <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0 group-hover:scale-105 transition-transform duration-200">
                  {sampleQuotes[0].user_avatar ? (
                    <Image
                      src={sampleQuotes[0].user_avatar}
                      alt={sampleQuotes[0].username}
                      width={48}
                      height={48}
                      className="object-cover"
                    />
                  ) : (
                    <span className="text-white font-bold text-sm md:text-lg">
                      {sampleQuotes[0].username?.charAt(0).toUpperCase() || 'U'}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-gray-900 text-sm md:text-base group-hover:text-blue-600 transition-colors duration-200">
                    {sampleQuotes[0].username || 'User'}
                  </h3>
                  <p className="text-xs md:text-sm text-gray-600">{sampleQuotes.length} quotes</p>
                  <p className="text-xs md:text-sm text-gray-600">
                    {new Set(sampleQuotes.map(q => q.author)).size} authors
                  </p>
                  <p className="text-xs text-blue-600 truncate group-hover:text-blue-700 transition-colors duration-200">
                    https://wordcy.com/u/{sampleQuotes[0].username || 'user'}
                  </p>
                </div>
              </Link>
            )}
          </div>

          {/* Sample Quotes Grid */}
          <div className="flex-1 space-y-3 md:space-y-4 max-h-96 lg:max-h-none overflow-y-auto lg:overflow-visible">
            {quotesLoading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-white"></div>
              </div>
            ) : sampleQuotes.length > 0 ? (
              sampleQuotes.map((quote) => (
                <div
                  key={quote.id}
                  className="bg-white/90 backdrop-blur-sm rounded-lg p-3 md:p-4 shadow-sm"
                >
                  <div className="flex items-start space-x-2 md:space-x-3">
                    <div className="flex-shrink-0">
                      {quote.book_cover_url ? (
                        <Image
                          src={quote.book_cover_url}
                          alt={quote.book_title}
                          width={60}
                          height={90}
                          className="rounded-lg shadow-sm object-cover md:w-20 md:h-30"
                        />
                      ) : (
                        <DefaultBookCover 
                          title={quote.book_title} 
                          author={quote.author} 
                          width={60} 
                          height={90} 
                        />
                      )}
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
                        <button className="text-gray-400 hover:text-gray-600 p-1">
                          <svg className="w-3 h-3 md:w-4 md:h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M6 10a2 2 0 11-4 0 2 2 0 014 0zM12 10a2 2 0 11-4 0 2 2 0 014 0zM16 12a2 2 0 100-4 2 2 0 000 4z" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 md:py-12">
                <div className="bg-white/90 backdrop-blur-sm rounded-lg p-4 md:p-8">
                  <svg className="w-12 h-12 md:w-16 md:h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10m0 0V6a2 2 0 00-2-2H9a2 2 0 00-2 2v2m10 0v10a2 2 0 01-2 2H9a2 2 0 01-2-2V8m0 0V6a2 2 0 012-2h10a2 2 0 012 2v2" />
                  </svg>
                  <h3 className="text-base md:text-lg font-semibold text-gray-900 mb-2">
                    No public quotes yet
                  </h3>
                  <p className="text-sm md:text-base text-gray-600 mb-4">
                    Be the first to share your favorite book quotes with the community!
                  </p>
                  <Link
                    href="/auth/login"
                    className="inline-block px-4 md:px-6 py-2 bg-blue-600 text-white text-sm md:text-base rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Start sharing quotes
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side - Hero Quote and Sign-in */}
        <div className="w-full lg:w-1/2 p-4 md:p-6 lg:p-8 flex flex-col justify-center min-h-96 lg:min-h-screen">
          {/* Random Quote Display */}
          {randomQuote ? (
            <div className="mb-8 lg:mb-12 text-center px-2">
              <blockquote className="text-lg md:text-xl lg:text-2xl xl:text-3xl font-light text-white mb-4 lg:mb-6 leading-relaxed">
                &ldquo;{randomQuote.content}&rdquo;
              </blockquote>
              <div className="text-white/80">
                <div className="font-semibold text-sm md:text-base">{randomQuote.author}</div>
                <div className="text-xs md:text-sm">{randomQuote.book_title}</div>
                {randomQuote.username && (
                  <div className="text-xs text-white/60 mt-1">
                    shared by{' '}
                    <Link 
                      href={`/u/${randomQuote.username}`}
                      className="text-white/80 hover:text-white hover:underline transition-colors duration-200"
                    >
                      @{randomQuote.username}
                    </Link>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="mb-8 lg:mb-12 text-center px-2">
              <blockquote className="text-lg md:text-xl lg:text-2xl xl:text-3xl font-light text-white mb-4 lg:mb-6 leading-relaxed">
                &ldquo;The best way to find out if you can trust somebody is to trust them.&rdquo;
              </blockquote>
              <div className="text-white/80">
                <div className="font-semibold text-sm md:text-base">Ernest Hemingway</div>
                <div className="text-xs md:text-sm">Example Quote</div>
                <div className="text-xs text-white/60 mt-1">
                  Start sharing quotes to see real user content here
                </div>
              </div>
            </div>
          )}

          {/* Call to Action */}
          <div className="text-center px-4">
            <h2 className="text-xl md:text-2xl font-bold text-white mb-3 md:mb-4">
              Save memorable quotes
            </h2>
            <p className="text-white/90 mb-6 md:mb-8 text-sm md:text-base">
              and discover inspiring ones ...
            </p>
            
            {/* Sign-in Buttons */}
            <div className="space-y-3 max-w-xs md:max-w-sm mx-auto">
              <Link
                href="/auth/login"
                className="w-full bg-white text-gray-900 py-2.5 md:py-3 px-4 md:px-6 rounded-lg font-medium hover:bg-gray-100 transition-colors flex items-center justify-center space-x-2 text-sm md:text-base"
              >
                <svg className="w-4 h-4 md:w-5 md:h-5" viewBox="0 0 24 24">
                  <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                <span>Sign in with Google</span>
              </Link>
              
              <Link
                href="/auth/login"
                className="w-full bg-red-600 text-white py-2.5 md:py-3 px-4 md:px-6 rounded-lg font-medium hover:bg-red-700 transition-colors flex items-center justify-center space-x-2 text-sm md:text-base"
              >
                <svg className="w-4 h-4 md:w-5 md:h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 0C5.374 0 0 5.373 0 12s5.374 12 12 12 12-5.373 12-12S18.626 0 12 0zm5.568 8.16c-.169 1.858-.896 3.65-2.068 5.12-1.194 1.494-2.8 2.633-4.568 3.24-.855.295-1.773.295-2.628 0-1.768-.607-3.374-1.746-4.568-3.24C2.564 11.81 1.837 10.018 1.668 8.16c.169-1.858.896-3.65 2.068-5.12C4.93.546 6.536-.593 8.304-1.2c.855-.295 1.773-.295 2.628 0 1.768.607 3.374 1.746 4.568 3.24 1.172 1.47 1.899 3.262 2.068 5.12z"/>
                </svg>
                <span>Sign in with email</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}