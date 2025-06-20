'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/components/auth-provider'
import Link from 'next/link'
import Image from 'next/image'

const DefaultBookCover = ({ title, author, width = 80, height = 120 }) => (
  <div 
    className="flex flex-col justify-between p-2 bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 text-white rounded-lg shadow-lg relative overflow-hidden"
    style={{ width, height, minWidth: width, minHeight: height }}
  >
    {/* Decorative pattern overlay */}
    <div className="absolute inset-0 opacity-10">
      <div className="absolute top-1 left-1 w-2 h-2 border border-white rounded-full"></div>
      <div className="absolute top-2 right-1 w-1 h-1 border border-white rotate-45"></div>
      <div className="absolute bottom-3 left-1 w-1.5 h-1.5 border border-white"></div>
      <div className="absolute bottom-1 right-1 w-1 h-1 bg-white rounded-full"></div>
    </div>
    
    {/* Content */}
    <div className="relative z-10">
      <div className="text-[8px] font-medium opacity-75 mb-1">BOOK</div>
      <h3 className="text-[9px] font-bold leading-tight line-clamp-3">
        {title || 'Book Title'}
      </h3>
    </div>
    
    <div className="relative z-10">
      <div className="text-[7px] opacity-75 mb-0.5">by</div>
      <div className="text-[8px] font-medium line-clamp-2">
        {author || 'Author Name'}
      </div>
    </div>
  </div>
)

export default function DashboardPage() {
  const { user, supabase } = useAuth()
  const [stats, setStats] = useState({ books: 0, quotes: 0, publicQuotes: 0 })
  const [recentQuotes, setRecentQuotes] = useState([])
  const [recentBooks, setRecentBooks] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user && supabase) {
      fetchDashboardData()
    }
  }, [user, supabase])

  const fetchDashboardData = async () => {
    try {
      // Fetch stats
      const { data: quotesData } = await supabase
        .from('quotes')
        .select('id, is_public, book_id')
        .eq('user_id', user.id)

      const uniqueBooks = new Set(quotesData?.map(quote => quote.book_id) || [])
      const publicQuotesCount = quotesData?.filter(quote => quote.is_public).length || 0

      setStats({
        books: uniqueBooks.size,
        quotes: quotesData?.length || 0,
        publicQuotes: publicQuotesCount
      })

      // Fetch recent quotes
      const { data: recentQuotesData } = await supabase
        .from('quotes')
        .select(`
          *,
          books (
            id,
            title,
            author,
            thumbnail_url
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(4)

      setRecentQuotes(recentQuotesData || [])

      // Fetch recent books - get books from user's recent quotes
      if (quotesData && quotesData.length > 0) {
        const recentBookIds = [...new Set(quotesData.map(quote => quote.book_id))].slice(0, 6)
        
        if (recentBookIds.length > 0) {
          const { data: recentBooksData } = await supabase
            .from('books')
            .select('*')
            .in('id', recentBookIds)
          
          setRecentBooks(recentBooksData || [])
        }
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center max-w-md mx-auto">
          <div className="w-20 h-20 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-blue-500/25">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">Welcome to Wordcy</h2>
          <p className="text-slate-600 dark:text-slate-400 mb-8 text-lg">Sign in to start collecting your favorite book quotes</p>
          <Link
            href="/auth/login"
            className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all duration-200 font-medium shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-105"
          >
            Sign In to Continue
            <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Link>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-blue-200 dark:border-blue-800 rounded-full animate-spin border-t-blue-600 dark:border-t-blue-400 mx-auto"></div>
            <div className="absolute inset-0 w-16 h-16 border-4 border-transparent rounded-full animate-ping border-t-blue-400 mx-auto"></div>
          </div>
          <p className="text-slate-600 dark:text-slate-400 mt-6 text-lg">Loading your dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-12">
          <div className="flex items-center space-x-4 mb-6">
            <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/25">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300 bg-clip-text text-transparent">
                Welcome back!
              </h1>
              <p className="text-slate-600 dark:text-slate-400 text-lg">
                Here's what's happening with your quote collection
              </p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="group relative bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl p-6 shadow-lg shadow-blue-500/5 dark:shadow-blue-500/5 border border-slate-200/50 dark:border-slate-700/50 hover:shadow-xl hover:shadow-blue-500/10 transition-all duration-300">
            <div className="flex items-center">
              <div className="relative">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/25">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl blur opacity-20 group-hover:opacity-30 transition duration-300"></div>
              </div>
              <div className="ml-6">
                <p className="text-3xl font-bold text-slate-900 dark:text-white mb-1">{stats.quotes}</p>
                <p className="text-slate-600 dark:text-slate-400 font-medium">Total Quotes</p>
              </div>
            </div>
          </div>

          <div className="group relative bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl p-6 shadow-lg shadow-emerald-500/5 dark:shadow-emerald-500/5 border border-slate-200/50 dark:border-slate-700/50 hover:shadow-xl hover:shadow-emerald-500/10 transition-all duration-300">
            <div className="flex items-center">
              <div className="relative">
                <div className="w-12 h-12 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/25">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-xl blur opacity-20 group-hover:opacity-30 transition duration-300"></div>
              </div>
              <div className="ml-6">
                <p className="text-3xl font-bold text-slate-900 dark:text-white mb-1">{stats.books}</p>
                <p className="text-slate-600 dark:text-slate-400 font-medium">Books</p>
              </div>
            </div>
          </div>

          <div className="group relative bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl p-6 shadow-lg shadow-purple-500/5 dark:shadow-purple-500/5 border border-slate-200/50 dark:border-slate-700/50 hover:shadow-xl hover:shadow-purple-500/10 transition-all duration-300">
            <div className="flex items-center">
              <div className="relative">
                <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/25">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m9.032 4.026a9.001 9.001 0 10-13.432 0m13.432 0A9.004 9.004 0 0012 21a9.004 9.004 0 00-5.716-2.684" />
                  </svg>
                </div>
                <div className="absolute -inset-1 bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl blur opacity-20 group-hover:opacity-30 transition duration-300"></div>
              </div>
              <div className="ml-6">
                <p className="text-3xl font-bold text-slate-900 dark:text-white mb-1">{stats.publicQuotes}</p>
                <p className="text-slate-600 dark:text-slate-400 font-medium">Public Quotes</p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl p-8 shadow-lg border border-slate-200/50 dark:border-slate-700/50 mb-12">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <Link
              href="/quotes/new"
              className="group relative bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-xl p-6 hover:from-blue-100 hover:to-blue-200 dark:hover:from-blue-800/30 dark:hover:to-blue-700/30 transition-all duration-300 border border-blue-200/50 dark:border-blue-700/50 hover:scale-105"
            >
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center mb-4 shadow-lg shadow-blue-500/25 group-hover:shadow-blue-500/40 transition-all duration-300">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <span className="text-base font-semibold text-blue-700 dark:text-blue-300">Add Quote</span>
            </Link>

            <Link
              href="/explore"
              className="group relative bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900/20 dark:to-emerald-800/20 rounded-xl p-6 hover:from-emerald-100 hover:to-emerald-200 dark:hover:from-emerald-800/30 dark:hover:to-emerald-700/30 transition-all duration-300 border border-emerald-200/50 dark:border-emerald-700/50 hover:scale-105"
            >
              <div className="w-12 h-12 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/25 group-hover:shadow-emerald-500/40 transition-all duration-300">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <span className="text-base font-semibold text-emerald-700 dark:text-emerald-300">Explore</span>
            </Link>

            <Link
              href="/quotes"
              className="group relative bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-xl p-6 hover:from-purple-100 hover:to-purple-200 dark:hover:from-purple-800/30 dark:hover:to-purple-700/30 transition-all duration-300 border border-purple-200/50 dark:border-purple-700/50 hover:scale-105"
            >
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl flex items-center justify-center mb-4 shadow-lg shadow-purple-500/25 group-hover:shadow-purple-500/40 transition-all duration-300">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <span className="text-base font-semibold text-purple-700 dark:text-purple-300">My Quotes</span>
            </Link>

            <Link
              href="/books"
              className="group relative bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 rounded-xl p-6 hover:from-orange-100 hover:to-orange-200 dark:hover:from-orange-800/30 dark:hover:to-orange-700/30 transition-all duration-300 border border-orange-200/50 dark:border-orange-700/50 hover:scale-105"
            >
              <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl flex items-center justify-center mb-4 shadow-lg shadow-orange-500/25 group-hover:shadow-orange-500/40 transition-all duration-300">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <span className="text-base font-semibold text-orange-700 dark:text-orange-300">My Books</span>
            </Link>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Recent Quotes */}
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl p-8 shadow-lg border border-slate-200/50 dark:border-slate-700/50">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Recent Quotes</h2>
              <Link
                href="/quotes"
                className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 text-sm font-semibold transition-colors"
              >
                View all →
              </Link>
            </div>

            {recentQuotes.length > 0 ? (
              <div className="space-y-6">
                {recentQuotes.map((quote) => (
                  <div key={quote.id} className="relative pl-6 border-l-4 border-blue-200 dark:border-blue-800">
                    <blockquote className="text-slate-700 dark:text-slate-300 italic text-lg leading-relaxed mb-3">
                      "{quote.content.substring(0, 120)}{quote.content.length > 120 ? '...' : ''}"
                    </blockquote>
                    <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">
                      — {quote.books?.author} • {quote.books?.title}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <p className="text-slate-500 dark:text-slate-400 mb-4">No quotes yet</p>
                <Link
                  href="/quotes/new"
                  className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200 text-sm font-medium shadow-lg shadow-blue-500/25"
                >
                  Add your first quote
                </Link>
              </div>
            )}
          </div>

          {/* Recent Books */}
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl p-8 shadow-lg border border-slate-200/50 dark:border-slate-700/50">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Recent Books</h2>
              <Link
                href="/books"
                className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 text-sm font-semibold transition-colors"
              >
                View all →
              </Link>
            </div>

            {recentBooks.length > 0 ? (
              <div className="grid grid-cols-3 gap-6">
                {recentBooks.map((book) => (
                  <Link
                    key={book.id}
                    href={`/books/${book.id}`}
                    className="group block"
                  >
                    <div className="mb-3 group-hover:scale-105 transition-transform duration-300">
                      {book.thumbnail_url || book.cover_url ? (
                        <div className="aspect-[2/3] bg-slate-100 dark:bg-slate-700 rounded-xl overflow-hidden shadow-lg">
                          <Image
                            src={book.thumbnail_url || book.cover_url}
                            alt={book.title}
                            width={80}
                            height={120}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.style.display = 'none'
                              e.target.nextSibling.style.display = 'block'
                            }}
                          />
                          <div style={{ display: 'none' }}>
                            <DefaultBookCover 
                              title={book.title} 
                              author={book.author} 
                              width={80} 
                              height={120} 
                            />
                          </div>
                        </div>
                      ) : (
                        <DefaultBookCover 
                          title={book.title} 
                          author={book.author} 
                          width={80} 
                          height={120} 
                        />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {book.title}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1 mt-1">
                        {book.author}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <p className="text-slate-500 dark:text-slate-400 mb-4">No books yet</p>
                <Link
                  href="/explore"
                  className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-emerald-600 to-blue-600 text-white rounded-lg hover:from-emerald-700 hover:to-blue-700 transition-all duration-200 text-sm font-medium shadow-lg shadow-emerald-500/25"
                >
                  Explore quotes to get started
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}