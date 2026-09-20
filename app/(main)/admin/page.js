'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { isAdmin } from '@/lib/admin'
import { devError } from '@/lib/utils'

export default function AdminPage() {
  const { user, supabase } = useAuth()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [statsLoading, setStatsLoading] = useState(true)
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalQuotes: 0,
    totalBooks: 0,
    publicQuotes: 0,
    crawledQuotes: 0,
    crawledBooks: 0,
    recentUsers: [],
    topAuthors: [],
    usersWithUsername: 0,
    usersWithoutUsername: 0
  })

  useEffect(() => {
    if (!user) {
      router.push('/auth/login')
      return
    }

    if (!isAdmin(user.email)) {
      router.push('/dashboard')
      return
    }

    setLoading(false)
    fetchAdminStats()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, router])

  const fetchAdminStats = async () => {
    if (!supabase) return

    setStatsLoading(true)

    try {
      // Fetch users count (from profiles table)
      const { count: usersCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })

      // Fetch quotes count
      const { count: quotesCount } = await supabase
        .from('quotes')
        .select('*', { count: 'exact', head: true })

      // Fetch books count
      const { count: booksCount } = await supabase
        .from('books')
        .select('*', { count: 'exact', head: true })

      // Fetch public quotes count
      const { count: publicQuotesCount } = await supabase
        .from('quotes')
        .select('*', { count: 'exact', head: true })
        .eq('is_public', true)

      // Fetch crawled quotes count (from unified quotes table)
      const { count: crawledQuotesCount } = await supabase
        .from('quotes')
        .select('*', { count: 'exact', head: true })
        .eq('source', 'crawled')

      // Fetch unique crawled books count
      const { data: crawledBooksData } = await supabase
        .from('quotes')
        .select('book_id')
        .eq('source', 'crawled')
        .limit(1000)

      const uniqueCrawledBooks = new Set()
      crawledBooksData?.forEach(q => {
        if (q.book_id) uniqueCrawledBooks.add(q.book_id)
      })

      // Fetch recent users with emails from admin API
      let recentUsers = []
      let usersWithUsername = 0
      let usersWithoutUsername = 0
      try {
        const usersResponse = await fetch('/api/admin/users?limit=5')
        if (usersResponse.ok) {
          const usersData = await usersResponse.json()
          recentUsers = usersData.users || []
          usersWithUsername = usersData.stats?.withUsername || 0
          usersWithoutUsername = usersData.stats?.withoutUsername || 0
        }
      } catch (error) {
        devError('Error fetching recent users:', error)
      }

      // Fetch top authors by quote count
      const { data: topAuthors } = await supabase
        .from('books')
        .select(`author, quotes(id)`)
        .limit(100)

      const authorStats = {}
      topAuthors?.forEach(book => {
        const author = book.author
        if (!authorStats[author]) {
          authorStats[author] = 0
        }
        authorStats[author] += book.quotes?.length || 0
      })

      const sortedAuthors = Object.entries(authorStats)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 5)
        .map(([author, count]) => ({ author, quoteCount: count }))

      setStats({
        totalUsers: usersCount || 0,
        totalQuotes: quotesCount || 0,
        totalBooks: booksCount || 0,
        publicQuotes: publicQuotesCount || 0,
        crawledQuotes: crawledQuotesCount || 0,
        crawledBooks: uniqueCrawledBooks.size,
        recentUsers: recentUsers || [],
        topAuthors: sortedAuthors,
        usersWithUsername,
        usersWithoutUsername
      })

    } catch (error) {
      devError('Error fetching admin stats:', error)
    } finally {
      setStatsLoading(false)
    }
  }

  if (!user || !isAdmin(user.email)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
          <p className="text-gray-700 dark:text-gray-300 mb-4">
            You don&apos;t have permission to access this page.
          </p>
          <Link
            href="/dashboard"
            className="inline-block px-6 py-3 bg-amber-700 text-white rounded-lg hover:bg-amber-800 transition-colors"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-amber-600"></div>
      </div>
    )
  }

  // Admin tool cards configuration
  const adminTools = [
    {
      href: '/admin/authors',
      title: 'Author Bios',
      description: 'Generate & manage AI author bios for SEO pages.',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      ),
      color: 'violet',
      tags: ['AI Generation', 'SEO']
    },
    {
      href: '/admin/books-management',
      title: 'Books',
      description: 'Manage user book library, edit info, and upload covers.',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      ),
      color: 'blue',
      tags: [`${stats.totalBooks} books`, 'User content']
    },
    {
      href: '/admin/crawler',
      title: 'Quote Crawler',
      description: 'Extract quotes from Goodreads books for explore.',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
        </svg>
      ),
      color: 'emerald',
      tags: ['Auto-metadata', 'Batch']
    },
    {
      href: '/admin/crawled-content',
      title: 'Crawled Content',
      description: 'Manage crawled quotes, edit metadata, delete content.',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
      color: 'purple',
      tags: [`${stats.crawledQuotes} quotes`, `${stats.crawledBooks} books`]
    },
    {
      href: '/admin/twitter-posting',
      title: 'Twitter/X',
      description: 'Configure automated quote posting and view history.',
      icon: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
        </svg>
      ),
      color: 'sky',
      tags: ['Auto-posting', 'Scheduling']
    },
    {
      href: '/admin/share-settings',
      title: 'Share Images',
      description: 'Configure quote image templates for sharing.',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      ),
      color: 'amber',
      tags: ['3 templates', '3 formats']
    },
    {
      href: '/admin/fonts',
      title: 'Fonts',
      description: 'Manage fonts for display and share images.',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h8m-8 6h16" />
        </svg>
      ),
      color: 'rose',
      tags: ['Display', 'Image fonts']
    },
    {
      href: '/admin/auth-providers',
      title: 'Auth Providers',
      description: 'Enable or disable authentication methods for users.',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
        </svg>
      ),
      color: 'teal',
      tags: ['Google', 'X/Twitter']
    },
    {
      href: '/admin/auth-events',
      title: 'Auth Events',
      description: 'Monitor signup and login activity, track errors.',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
      color: 'indigo',
      tags: ['Monitoring', 'Errors']
    },
    {
      href: '/admin/users',
      title: 'Users',
      description: 'View and manage all registered users.',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ),
      color: 'cyan',
      tags: [`${stats.totalUsers} users`]
    },
    {
      href: '/admin/topics',
      title: 'Topic Categorization',
      description: 'AI-powered quote categorization for programmatic SEO.',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
        </svg>
      ),
      color: 'orange',
      tags: ['AI', 'SEO', 'Batch']
    }
  ]

  const colorClasses = {
    violet: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
    blue: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    emerald: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    purple: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
    sky: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
    amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    rose: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
    teal: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
    indigo: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
    cyan: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',
    orange: 'bg-orange-500/10 text-orange-600 dark:text-orange-400'
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Welcome back, {user?.user_metadata?.full_name || 'Admin'}
            </p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            ← Back to Dashboard
          </Link>
        </div>

        {statsLoading ? <AdminDashboardSkeleton /> : <>
        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard label="Total Users" value={stats.totalUsers} color="blue" />
          <StatCard label="Total Quotes" value={stats.totalQuotes} color="emerald" />
          <StatCard label="Total Books" value={stats.totalBooks} color="purple" />
          <StatCard label="Public Quotes" value={stats.publicQuotes} color="amber" />
        </div>

        {/* Admin Tools */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Admin Tools</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {adminTools.map((tool) => (
              <Link
                key={tool.href}
                href={tool.href}
                className="group bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 hover:border-amber-500/50 dark:hover:border-amber-500/50 hover:shadow-lg transition-all duration-200"
              >
                <div className="flex items-start gap-4">
                  <div className={`p-2.5 rounded-lg ${colorClasses[tool.color]}`}>
                    {tool.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-gray-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                        {tool.title}
                      </h3>
                      <svg className="w-4 h-4 text-gray-400 group-hover:text-amber-500 group-hover:translate-x-0.5 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                      {tool.description}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {tool.tags.map((tag, i) => (
                        <span key={i} className="text-xs text-gray-500 dark:text-gray-500">
                          {tag}{i < tool.tags.length - 1 && <span className="ml-2">•</span>}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Activity Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Users */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900 dark:text-white">Recent Users</h3>
              <Link
                href="/admin/users"
                className="text-sm text-amber-700 dark:text-amber-300 hover:underline"
              >
                View all →
              </Link>
            </div>
            <div className="space-y-3">
              {stats.recentUsers.length > 0 ? (
                <>
                  {/* Header row */}
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 pb-2 border-b border-gray-100 dark:border-gray-700">
                    <span className="flex-1">Email</span>
                    <span className="w-16 text-center">Quotes</span>
                    <span className="w-24 text-right">Joined</span>
                  </div>
                  {stats.recentUsers.map((recentUser) => (
                    <Link
                      key={recentUser.id}
                      href={`/admin/users/${recentUser.id}`}
                      aria-label={`View quotes saved by ${recentUser.email}`}
                      className="flex items-center justify-between py-2 -mx-2 px-2 rounded-md border-b border-gray-100 dark:border-gray-700 last:border-0 hover:bg-amber-50 dark:hover:bg-amber-900/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                    >
                      <span className="flex-1 text-sm text-gray-900 dark:text-white truncate pr-2">
                        {recentUser.email}
                      </span>
                      <span className="w-16 text-center">
                        <span className={`inline-flex items-center justify-center min-w-[1.5rem] px-1.5 py-0.5 rounded-full text-xs font-medium ${
                          recentUser.quotesCount > 0
                            ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                        }`}>
                          {recentUser.quotesCount}
                        </span>
                      </span>
                      <span className="w-24 text-right text-sm text-gray-500 dark:text-gray-400">
                        {new Date(recentUser.created_at).toLocaleDateString()}
                      </span>
                    </Link>
                  ))}
                </>
              ) : (
                <p className="text-gray-500 dark:text-gray-400 text-sm">No recent users</p>
              )}
            </div>
          </div>

          {/* Top Authors */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Top Authors</h3>
            <div className="space-y-3">
              {stats.topAuthors.length > 0 ? (
                stats.topAuthors.map((author, i) => (
                  <div key={author.author} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-0">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-gray-400 w-5">{i + 1}</span>
                      <span className="font-medium text-gray-900 dark:text-white">{author.author}</span>
                    </div>
                    <span className="text-sm px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-full">
                      {author.quoteCount} quotes
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 dark:text-gray-400 text-sm">No authors data</p>
              )}
            </div>
          </div>
        </div>
        </>}
      </div>
    </div>
  )
}

function StatCard({ label, value, color }) {
  const colorStyles = {
    blue: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
    emerald: 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800',
    purple: 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800',
    amber: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'
  }

  const iconColors = {
    blue: 'text-blue-600 dark:text-blue-400',
    emerald: 'text-emerald-600 dark:text-emerald-400',
    purple: 'text-purple-600 dark:text-purple-400',
    amber: 'text-amber-600 dark:text-amber-400'
  }

  return (
    <div className={`rounded-xl border p-4 ${colorStyles[color]}`}>
      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${iconColors[color]}`}>{value.toLocaleString()}</p>
    </div>
  )
}

function AdminDashboardSkeleton() {
  return (
    <div className="animate-pulse motion-reduce:animate-none" aria-label="Loading dashboard data" role="status">
      <span className="sr-only">Loading dashboard data</span>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[0, 1, 2, 3].map((index) => <div key={index} className="h-[90px] rounded-xl bg-gray-100 dark:bg-gray-800" />)}
      </div>
      <div className="mb-8">
        <div className="h-6 w-28 rounded bg-gray-100 dark:bg-gray-800 mb-4" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 11 }, (_, index) => <div key={index} className="h-[138px] rounded-xl bg-gray-100 dark:bg-gray-800" />)}
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[0, 1].map((index) => <div key={index} className="h-[150px] rounded-xl bg-gray-100 dark:bg-gray-800" />)}
      </div>
    </div>
  )
}
