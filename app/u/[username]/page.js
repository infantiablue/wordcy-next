'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import Image from 'next/image'
import Link from 'next/link'

export default function PublicProfilePage() {
  const params = useParams()
  const username = params.username
  
  const [supabase] = useState(() => 
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL || '',
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
    )
  )
  
  const [profile, setProfile] = useState(null)
  const [quotes, setQuotes] = useState([])
  const [stats, setStats] = useState({ books: 0, quotes: 0 })
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (username && supabase) {
      fetchPublicProfile()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username, supabase])

  const fetchPublicProfile = async () => {
    try {
      // Fetch user profile by username
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('username', username)
        .single()

      if (profileError || !profileData) {
        setNotFound(true)
        setLoading(false)
        return
      }

      setProfile(profileData)

      // Fetch public quotes with book information
      const { data: quotesData, error: quotesError } = await supabase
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
        .eq('user_id', profileData.id)
        .eq('is_public', true)
        .order('created_at', { ascending: false })

      if (quotesError) {
        console.error('Error fetching quotes:', quotesError)
        return
      }

      setQuotes(quotesData || [])

      // Calculate stats
      const uniqueBooks = new Set(quotesData?.map(quote => quote.book_id) || [])
      setStats({
        books: uniqueBooks.size,
        quotes: quotesData?.length || 0
      })
    } catch (error) {
      console.error('Error fetching public profile:', error)
      setNotFound(true)
    } finally {
      setLoading(false)
    }
  }

  const getFontClass = (fontName) => {
    const fontMap = {
      'Inter': 'font-sans',
      'Roboto': 'font-sans',
      'Open Sans': 'font-sans',
      'Lato': 'font-sans',
      'Montserrat': 'font-sans',
      'Source Sans Pro': 'font-sans',
      'Nunito': 'font-sans',
      'Raleway': 'font-sans',
      'Ubuntu': 'font-sans',
      'Merriweather': 'font-serif',
      'Playfair Display': 'font-serif',
      'Lora': 'font-serif',
      'Crimson Text': 'font-serif',
      'Libre Baskerville': 'font-serif'
    }
    return fontMap[fontName] || 'font-sans'
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  if (notFound || !profile) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Profile Not Found
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            The user @{username} could not be found.
          </p>
          <Link
            href="/"
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Go Home
          </Link>
        </div>
      </div>
    )
  }

  return (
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
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                      {stats.quotes}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {stats.quotes === 1 ? 'Quote' : 'Quotes'}
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600 dark:text-green-400">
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
                  style={{ fontFamily: profile.display_font || 'Inter' }}
                >
                  {/* Book Cover Header */}
                  {quote.books?.thumbnail_url ? (
                    <div className="relative h-32 bg-gradient-to-r from-blue-500 to-purple-600">
                      <div className="absolute bottom-0 left-4">
                        {quote.books.thumbnail_url.includes('supabase') ? (
                          <Image
                            src={quote.books.thumbnail_url}
                            alt={quote.books.title}
                            width={80}
                            height={120}
                            className="shadow-lg rounded object-cover"
                          />
                        ) : (
                          <img
                            src={quote.books.thumbnail_url}
                            alt={quote.books.title}
                            className="w-20 h-30 shadow-lg rounded object-cover"
                            style={{ width: '80px', height: '120px' }}
                            onError={(e) => {
                              e.target.style.display = 'none'
                            }}
                          />
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="relative h-32 bg-gradient-to-r from-blue-500 to-purple-600">
                      <div className="absolute bottom-0 left-4">
                        <div className="w-20 h-30 bg-gradient-to-br from-gray-600 via-purple-600 to-indigo-700 text-white rounded-lg shadow-lg flex items-center justify-center text-xs font-bold">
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
                    
                    <div className="border-t border-gray-200 dark:border-gray-600 pt-4">
                      <div className="mb-3">
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {quote.books?.author}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {quote.books?.title}
                        </p>
                        {quote.page_number && (
                          <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                            Page {quote.page_number}
                          </p>
                        )}
                      </div>
                      
                      <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-500">
                        <span>Added {formatDate(quote.created_at)}</span>
                        <div className="flex items-center">
                          <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                          </svg>
                          Public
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
                className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
              >
                Wordcy
              </Link>
              {' '}— Save and share your favorite book quotes
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}