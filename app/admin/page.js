'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const ADMIN_EMAIL = 'dangtruong@gmail.com'

export default function AdminPage() {
  const { user, supabase } = useAuth()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalQuotes: 0,
    totalBooks: 0,
    publicQuotes: 0,
    recentUsers: [],
    recentQuotes: [],
    recentBooks: [],
    topAuthors: [],
    userActivity: []
  })

  useEffect(() => {
    if (!user) {
      router.push('/auth/login')
      return
    }

    if (user.email !== ADMIN_EMAIL) {
      router.push('/dashboard')
      return
    }

    fetchAdminStats()
  }, [user, router])

  const fetchAdminStats = async () => {
    if (!supabase) return

    try {
      // Fetch total users
      const { count: usersCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })

      // Fetch total quotes
      const { count: quotesCount } = await supabase
        .from('quotes')
        .select('*', { count: 'exact', head: true })

      // Fetch total books
      const { count: booksCount } = await supabase
        .from('books')
        .select('*', { count: 'exact', head: true })

      // Fetch public quotes count
      const { count: publicQuotesCount } = await supabase
        .from('quotes')
        .select('*', { count: 'exact', head: true })
        .eq('is_public', true)

      // Fetch recent users (last 10)
      const { data: recentUsers } = await supabase
        .from('profiles')
        .select('id, username, avatar_url, created_at')
        .order('created_at', { ascending: false })
        .limit(10)

      // Fetch recent quotes with book and user info
      const { data: recentQuotes } = await supabase
        .from('quotes')
        .select(`
          id,
          content,
          created_at,
          is_public,
          books (title, author),
          profiles (username)
        `)
        .order('created_at', { ascending: false })
        .limit(10)

      // Fetch recent books
      const { data: recentBooks } = await supabase
        .from('books')
        .select('id, title, author, thumbnail_url, created_at')
        .order('created_at', { ascending: false })
        .limit(10)

      // Fetch top authors by quote count
      const { data: authorStats } = await supabase
        .from('books')
        .select(`
          author,
          quotes (id)
        `)

      // Process top authors
      const authorCounts = {}
      authorStats?.forEach(book => {
        const author = book.author
        const quoteCount = book.quotes?.length || 0
        authorCounts[author] = (authorCounts[author] || 0) + quoteCount
      })

      const topAuthors = Object.entries(authorCounts)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 10)
        .map(([author, count]) => ({ author, count }))

      // Fetch user activity (users with quote counts)
      const { data: userActivity } = await supabase
        .from('profiles')
        .select(`
          id,
          username,
          quotes (id)
        `)
        .limit(20)

      const processedUserActivity = userActivity?.map(user => ({
        ...user,
        quoteCount: user.quotes?.length || 0
      }))
        .sort((a, b) => b.quoteCount - a.quoteCount)
        .slice(0, 10) || []

      setStats({
        totalUsers: usersCount || 0,
        totalQuotes: quotesCount || 0,
        totalBooks: booksCount || 0,
        publicQuotes: publicQuotesCount || 0,
        recentUsers: recentUsers || [],
        recentQuotes: recentQuotes || [],
        recentBooks: recentBooks || [],
        topAuthors: topAuthors || [],
        userActivity: processedUserActivity || []
      })
    } catch (error) {
      console.error('Error fetching admin stats:', error)
    } finally {
      setLoading(false)
    }
  }

  if (!user || user.email !== ADMIN_EMAIL) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            You don't have permission to access this page.
          </p>
          <Link
            href="/dashboard"
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                  Admin Dashboard
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                  Manage Wordcy application
                </p>
              </div>
              <div className="flex items-center space-x-4">
                <span className="px-3 py-1 bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-full text-sm font-medium">
                  Admin Access
                </span>
                <button
                  onClick={fetchAdminStats}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Refresh Data
                </button>
              </div>
            </div>

          </div>

          {/* Content */}
              {/* Stats Overview */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center">
                <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                  <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalUsers}</p>
                  <p className="text-gray-600 dark:text-gray-400">Total Users</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                  <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalQuotes}</p>
                  <p className="text-gray-600 dark:text-gray-400">Total Quotes</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center">
                <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                  <svg className="w-6 h-6 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalBooks}</p>
                  <p className="text-gray-600 dark:text-gray-400">Total Books</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center">
                <div className="p-2 bg-orange-100 dark:bg-orange-900 rounded-lg">
                  <svg className="w-6 h-6 text-orange-600 dark:text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m9.032 4.026a9.001 9.001 0 10-13.432 0m13.432 0A9.004 9.004 0 0012 21a9.004 9.004 0 00-5.716-2.684" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.publicQuotes}</p>
                  <p className="text-gray-600 dark:text-gray-400">Public Quotes</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-8 mb-8">
            {/* Recent Users */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Recent Users</h2>
              <div className="space-y-3">
                {stats.recentUsers.map((user) => (
                  <div key={user.id} className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                      {user.avatar_url ? (
                        <img src={user.avatar_url} alt="Avatar" className="w-10 h-10 rounded-full object-cover" />
                      ) : (
                        <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 dark:text-white">
                        {user.username || 'No username'}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {new Date(user.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Authors */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Top Authors by Quotes</h2>
              <div className="space-y-3">
                {stats.topAuthors.map((author, index) => (
                  <div key={author.author} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                        {index + 1}
                      </span>
                      <span className="font-medium text-gray-900 dark:text-white">{author.author}</span>
                    </div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">{author.count} quotes</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Recent Quotes */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Recent Quotes</h2>
              <div className="space-y-3">
                {stats.recentQuotes.map((quote) => (
                  <div key={quote.id} className="border-l-4 border-blue-200 dark:border-blue-800 pl-3 py-2">
                    <blockquote className="text-sm text-gray-700 dark:text-gray-300 italic mb-1">
                      "{quote.content.substring(0, 80)}{quote.content.length > 80 ? '...' : ''}"
                    </blockquote>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      by {quote.profiles?.username || 'Anonymous'} • {quote.books?.author}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-500">
                      {new Date(quote.created_at).toLocaleDateString()}
                      {quote.is_public && <span className="ml-2 text-green-600">• Public</span>}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* User Activity */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Most Active Users</h2>
              <div className="space-y-3">
                {stats.userActivity.map((user, index) => (
                  <div key={user.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <span className="w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                        {index + 1}
                      </span>
                      <span className="font-medium text-gray-900 dark:text-white">
                        {user.username || 'No username'}
                      </span>
                    </div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">{user.quoteCount} quotes</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Books */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Recent Books</h2>
              <div className="space-y-3">
                {stats.recentBooks.map((book) => (
                  <div key={book.id} className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="w-12 h-16 bg-gray-200 dark:bg-gray-600 rounded">
                      {book.thumbnail_url ? (
                        <img src={book.thumbnail_url} alt={book.title} className="w-full h-full object-cover rounded" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 dark:text-white text-sm line-clamp-2">
                        {book.title}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-1">
                        {book.author}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-500">
                        {new Date(book.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}