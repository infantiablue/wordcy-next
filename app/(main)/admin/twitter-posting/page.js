'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { isAdmin } from '@/lib/admin'
import { useToast } from '@/hooks/useToast'
import { formatTimeAgo } from '@/lib/twitter-utils'

export default function TwitterPostingPage() {
  const { user } = useAuth()
  const router = useRouter()
  const { showSuccess, showError } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [posting, setPosting] = useState(false)
  const [previewing, setPreviewing] = useState(false)

  const [config, setConfig] = useState({
    enabled: false,
    schedule_times: ['08:00', '12:00', '17:00', '21:00'],
    quote_source: 'both',
    timezone: 'Asia/Ho_Chi_Minh',
    hashtags: '#BookTwitter #QOTD'
  })

  const [stats, setStats] = useState({
    totalPosts: 0,
    postsThisWeek: 0,
    postsThisMonth: 0,
    successRate: 100,
    queueSize: 0,
    userQuotesQueue: 0,
    crawledQuotesQueue: 0
  })

  const [recentPosts, setRecentPosts] = useState([])
  const [loadingPosts, setLoadingPosts] = useState(true)
  const [refreshingStats, setRefreshingStats] = useState(false)
  const [previewQuote, setPreviewQuote] = useState(null)
  const [editedTweetText, setEditedTweetText] = useState('')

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
    fetchData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, router])

  const fetchData = useCallback(async () => {
    setLoadingPosts(true)
    try {
      const response = await fetch('/api/admin/twitter-posting')
      const data = await response.json()

      if (data.success) {
        setConfig(data.config)
        setStats(data.stats)
        setRecentPosts(data.recentPosts || [])
      } else {
        showError(data.error || 'Failed to fetch data')
      }
    } catch (error) {
      console.error('Error fetching twitter posting data:', error)
      showError('Failed to fetch data')
    } finally {
      setLoadingPosts(false)
    }
  }, [showError])

  const handleRefreshStats = async () => {
    const tweetIds = recentPosts
      .filter(post => post.tweet_id && !post.error_message)
      .map(post => post.tweet_id)

    if (tweetIds.length === 0) {
      showError('No tweets to fetch stats for')
      return
    }

    setRefreshingStats(true)
    try {
      const response = await fetch('/api/admin/twitter-posting/stats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tweetIds })
      })
      const data = await response.json()

      if (data.success) {
        // Update recentPosts with fetched metrics
        setRecentPosts(prev => prev.map(post => {
          const metrics = data.metrics[post.tweet_id]
          if (metrics) {
            return { ...post, ...metrics }
          }
          return post
        }))
        showSuccess('Stats refreshed!')
      } else {
        showError(data.error || 'Failed to fetch stats')
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
      showError('Failed to fetch stats')
    } finally {
      setRefreshingStats(false)
    }
  }

  const handleSaveConfig = async () => {
    setSaving(true)
    try {
      const response = await fetch('/api/admin/twitter-posting', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      })
      const data = await response.json()

      if (data.success) {
        showSuccess('Config saved successfully')
        setConfig(data.config)
      } else {
        showError(data.error || 'Failed to save config')
      }
    } catch (error) {
      console.error('Error saving config:', error)
      showError('Failed to save config')
    } finally {
      setSaving(false)
    }
  }

  const handlePreview = async () => {
    setPreviewing(true)
    setPreviewQuote(null)
    try {
      const response = await fetch('/api/admin/twitter-posting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'preview' })
      })
      const data = await response.json()

      if (data.success) {
        setPreviewQuote(data)
        setEditedTweetText(data.tweetText)
      } else {
        showError(data.message || 'No quotes available')
      }
    } catch (error) {
      console.error('Error previewing quote:', error)
      showError('Failed to preview quote')
    } finally {
      setPreviewing(false)
    }
  }

  const handlePostNow = async () => {
    if (!confirm('Are you sure you want to post this tweet to X now?')) {
      return
    }

    setPosting(true)
    try {
      const response = await fetch('/api/admin/twitter-posting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'post',
          customContent: editedTweetText || undefined,
          quoteId: previewQuote?.quote?.id,
          quoteSource: previewQuote?.quote?.source
        })
      })
      const data = await response.json()

      if (data.success) {
        showSuccess('Tweet posted successfully!')
        fetchData() // Refresh data
        setPreviewQuote(null)
        setEditedTweetText('')
      } else {
        showError(data.message || 'Failed to post tweet')
      }
    } catch (error) {
      console.error('Error posting tweet:', error)
      showError('Failed to post tweet')
    } finally {
      setPosting(false)
    }
  }

  const handleScheduleTimeChange = (index, value) => {
    const newTimes = [...config.schedule_times]
    newTimes[index] = value
    setConfig({ ...config, schedule_times: newTimes })
  }

  const addScheduleTime = () => {
    if (config.schedule_times.length < 6) {
      setConfig({
        ...config,
        schedule_times: [...config.schedule_times, '12:00']
      })
    }
  }

  const removeScheduleTime = (index) => {
    if (config.schedule_times.length > 1) {
      const newTimes = config.schedule_times.filter((_, i) => i !== index)
      setConfig({ ...config, schedule_times: newTimes })
    }
  }

  if (!user || !isAdmin(user.email)) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            You don&apos;t have permission to access this page.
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
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Twitter/X Posting</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">
                Manage automated quote posting to X
              </p>
            </div>
            <Link
              href="/admin"
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
            >
              ← Back to Admin
            </Link>
          </div>

          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Posts</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalPosts}</p>
                </div>
                <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-full">
                  <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">This Week</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.postsThisWeek}</p>
                </div>
                <div className="p-3 bg-green-100 dark:bg-green-900 rounded-full">
                  <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Success Rate</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.successRate}%</p>
                </div>
                <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-full">
                  <svg className="w-6 h-6 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Queue Size</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.queueSize}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {stats.userQuotesQueue} user / {stats.crawledQuotesQueue} crawled
                  </p>
                </div>
                <div className="p-3 bg-orange-100 dark:bg-orange-900 rounded-full">
                  <svg className="w-6 h-6 text-orange-600 dark:text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Configuration */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">Configuration</h2>

              {/* Enable Toggle */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Auto-posting
                  </label>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Enable scheduled posting to X
                  </p>
                </div>
                <button
                  onClick={() => setConfig({ ...config, enabled: !config.enabled })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    config.enabled ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      config.enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Quote Source */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Quote Source
                </label>
                <select
                  value={config.quote_source}
                  onChange={(e) => setConfig({ ...config, quote_source: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="both">Both (User + Crawled)</option>
                  <option value="quotes">User Quotes Only</option>
                  <option value="crawled_quotes">Crawled Quotes Only</option>
                </select>
              </div>

              {/* Hashtags */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Hashtags
                </label>
                <input
                  type="text"
                  value={config.hashtags || ''}
                  onChange={(e) => setConfig({ ...config, hashtags: e.target.value })}
                  placeholder="#BookTwitter #QOTD"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Hashtags to append to each tweet (leave empty for no hashtags)
                </p>
              </div>

              {/* Schedule Times */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Schedule Times ({config.timezone})
                </label>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                  Times must be on the hour or half hour to align with cron schedule
                </p>
                <div className="space-y-2">
                  {config.schedule_times.map((time, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <select
                        value={time}
                        onChange={(e) => handleScheduleTimeChange(index, e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      >
                        {Array.from({ length: 48 }, (_, i) => {
                          const hour = Math.floor(i / 2).toString().padStart(2, '0')
                          const minute = i % 2 === 0 ? '00' : '30'
                          const timeValue = `${hour}:${minute}`
                          return (
                            <option key={timeValue} value={timeValue}>
                              {timeValue}
                            </option>
                          )
                        })}
                      </select>
                      {config.schedule_times.length > 1 && (
                        <button
                          onClick={() => removeScheduleTime(index)}
                          className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {config.schedule_times.length < 6 && (
                  <button
                    onClick={addScheduleTime}
                    className="mt-2 text-sm text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    + Add time slot
                  </button>
                )}
              </div>

              <button
                onClick={handleSaveConfig}
                disabled={saving}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Saving...' : 'Save Configuration'}
              </button>
            </div>

            {/* Manual Actions */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">Manual Actions</h2>

              <div className="flex space-x-4 mb-6">
                <button
                  onClick={handlePreview}
                  disabled={previewing}
                  className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
                >
                  {previewing ? 'Loading...' : 'Preview Next Quote'}
                </button>
                <button
                  onClick={handlePostNow}
                  disabled={posting || !previewQuote || editedTweetText.length > 280 || editedTweetText.trim().length === 0}
                  title={!previewQuote ? 'Preview a quote first' : editedTweetText.length > 280 ? 'Tweet exceeds 280 characters' : editedTweetText.trim().length === 0 ? 'Tweet content is empty' : ''}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {posting ? 'Posting...' : 'Post Now'}
                </button>
              </div>

              {/* Preview Panel */}
              {previewQuote && (
                <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between mb-3">
                    <span className={`text-sm font-medium ${
                      editedTweetText.length > 280
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-gray-600 dark:text-gray-400'
                    }`}>
                      {editedTweetText.length}/280 chars
                      {editedTweetText.length > 280 && ' (too long!)'}
                    </span>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      previewQuote.quote?.source === 'quotes'
                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                        : 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
                    }`}>
                      {previewQuote.quote?.source === 'quotes' ? 'User Quote' : 'Crawled'}
                    </span>
                  </div>
                  <textarea
                    value={editedTweetText}
                    onChange={(e) => setEditedTweetText(e.target.value)}
                    className="w-full h-48 px-3 py-2 text-sm font-mono text-gray-900 dark:text-white bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Edit tweet content..."
                  />
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    You can edit the content above before posting.
                  </p>
                </div>
              )}

              {!previewQuote && (
                <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-8 border border-gray-200 dark:border-gray-700 text-center">
                  <p className="text-gray-500 dark:text-gray-400">
                    Click &quot;Preview Next Quote&quot; to see what will be posted
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Recent Posts */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Posts</h2>
              <button
                onClick={handleRefreshStats}
                disabled={refreshingStats || recentPosts.filter(p => p.tweet_id && !p.error_message).length === 0}
                className="flex items-center gap-2 px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title="Fetch engagement stats from X API"
              >
                <svg className={`w-4 h-4 ${refreshingStats ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                {refreshingStats ? 'Fetching...' : 'Refresh Stats'}
              </button>
            </div>

            {loadingPosts ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
              </div>
            ) : recentPosts.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                No posts yet. Use &quot;Post Now&quot; to create your first tweet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left py-3 px-2 font-medium text-gray-900 dark:text-white">Content</th>
                      <th className="text-left py-3 px-2 font-medium text-gray-900 dark:text-white">Source</th>
                      <th className="text-left py-3 px-2 font-medium text-gray-900 dark:text-white">Posted</th>
                      <th className="text-left py-3 px-2 font-medium text-gray-900 dark:text-white">Status</th>
                      <th className="text-center py-3 px-2 font-medium text-gray-900 dark:text-white" title="Impressions">
                        <svg className="w-4 h-4 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </th>
                      <th className="text-center py-3 px-2 font-medium text-gray-900 dark:text-white" title="Likes">
                        <svg className="w-4 h-4 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                        </svg>
                      </th>
                      <th className="text-center py-3 px-2 font-medium text-gray-900 dark:text-white" title="Retweets">
                        <svg className="w-4 h-4 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                      </th>
                      <th className="text-left py-3 px-2 font-medium text-gray-900 dark:text-white">Link</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentPosts.map((post) => (
                      <tr key={post.id} className="border-b border-gray-100 dark:border-gray-700/50">
                        <td className="py-3 px-2">
                          <p className="text-sm text-gray-900 dark:text-white truncate max-w-xs" title={post.tweet_content}>
                            {post.tweet_content?.substring(0, 60) || 'N/A'}...
                          </p>
                        </td>
                        <td className="py-3 px-2">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                            post.quote_source === 'quotes'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                              : 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
                          }`}>
                            {post.quote_source === 'quotes' ? 'User' : 'Crawled'}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-sm text-gray-600 dark:text-gray-400">
                          {formatTimeAgo(post.posted_at)}
                        </td>
                        <td className="py-3 px-2">
                          {post.error_message ? (
                            <span className="inline-flex items-center text-red-600 dark:text-red-400" title={post.error_message}>
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </span>
                          ) : post.tweet_id ? (
                            <span className="inline-flex items-center text-green-600 dark:text-green-400">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="py-3 px-2 text-center text-sm text-gray-600 dark:text-gray-400">
                          {post.impressions != null ? post.impressions.toLocaleString() : '-'}
                        </td>
                        <td className="py-3 px-2 text-center text-sm text-gray-600 dark:text-gray-400">
                          {post.likes != null ? post.likes.toLocaleString() : '-'}
                        </td>
                        <td className="py-3 px-2 text-center text-sm text-gray-600 dark:text-gray-400">
                          {post.retweets != null ? post.retweets.toLocaleString() : '-'}
                        </td>
                        <td className="py-3 px-2">
                          {post.tweet_url ? (
                            <a
                              href={post.tweet_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 dark:text-blue-400 hover:underline text-sm"
                            >
                              View
                            </a>
                          ) : (
                            <span className="text-gray-400 text-sm">-</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
