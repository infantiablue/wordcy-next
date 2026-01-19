'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { isAdmin } from '@/lib/admin'
import { useToast } from '@/hooks/useToast'
import { devError } from '@/lib/utils'
import { formatTimeAgo } from '@/lib/twitter-utils'
import { IMAGE_FONTS } from '@/lib/constants/share-image'
import { REDDIT_SIZES } from '@/lib/constants/reddit-image'
import { FontSelect } from '@/components/font-select'

// Pinterest icon component
function PinterestIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0a12 12 0 0 0-4.373 23.178c-.07-.633-.133-1.605.028-2.296.146-.626.943-3.998.943-3.998s-.24-.481-.24-1.192c0-1.117.647-1.951 1.453-1.951.685 0 1.016.515 1.016 1.131 0 .69-.439 1.72-.666 2.677-.189.802.402 1.456 1.193 1.456 1.432 0 2.532-1.51 2.532-3.689 0-1.929-1.386-3.276-3.367-3.276-2.293 0-3.64 1.72-3.64 3.497 0 .693.266 1.435.599 1.838.066.08.076.149.056.23-.061.254-.197.802-.224.915-.035.147-.116.178-.267.107-.997-.464-1.62-1.923-1.62-3.093 0-2.518 1.83-4.831 5.278-4.831 2.77 0 4.924 1.974 4.924 4.612 0 2.753-1.736 4.97-4.147 4.97-.81 0-1.572-.421-1.834-.919l-.498 1.902c-.181.696-.669 1.568-.994 2.1A12 12 0 1 0 12 0z"/>
    </svg>
  )
}

// X/Twitter icon component
function XIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
    </svg>
  )
}

// Reddit icon component
function RedditIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z"/>
    </svg>
  )
}

// REDDIT_SIZES imported from @/lib/constants/reddit-image

// Reddit Tab Component - Image Generator for r/QuotesPorn
function RedditTab({ showSuccess, showError }) {
  const [quoteUrl, setQuoteUrl] = useState('')
  const [size, setSize] = useState('landscape')
  const [includeAuthor, setIncludeAuthor] = useState(false)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [loading, setLoading] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [quoteData, setQuoteData] = useState(null)
  const [imageKey, setImageKey] = useState(0)

  // Extract quote ID from URL
  const extractQuoteId = (url) => {
    const match = url.match(/\/q\/([a-f0-9-]{36})/i)
    return match ? match[1] : null
  }

  // Fetch quote data for preview info
  const fetchQuoteData = async (quoteId) => {
    try {
      const response = await fetch(`/api/quotes/${quoteId}`)
      if (!response.ok) throw new Error('Quote not found')
      return await response.json()
    } catch (error) {
      devError('Failed to fetch quote:', error)
      return null
    }
  }

  const handleGenerate = async () => {
    const quoteId = extractQuoteId(quoteUrl)
    if (!quoteId) {
      showError('Invalid quote URL. Use format: https://wordcy.com/q/{uuid}')
      return
    }

    setLoading(true)
    try {
      // Fetch quote data for title generation
      const data = await fetchQuoteData(quoteId)
      if (!data) {
        showError('Quote not found')
        setLoading(false)
        return
      }
      setQuoteData(data)

      // Generate preview URL with timestamp to bust cache
      const timestamp = Date.now()
      setPreviewUrl(`/api/og/reddit?id=${quoteId}&size=${size}&includeAuthor=${includeAuthor}&t=${timestamp}`)
      setImageKey(prev => prev + 1)
      showSuccess('Image generated!')
    } catch (error) {
      showError('Failed to generate image')
    } finally {
      setLoading(false)
    }
  }

  const handleRegenerate = () => {
    if (!previewUrl) return
    // Update timestamp to fetch new Unsplash background
    const timestamp = Date.now()
    const quoteId = extractQuoteId(quoteUrl)
    setPreviewUrl(`/api/og/reddit?id=${quoteId}&size=${size}&includeAuthor=${includeAuthor}&t=${timestamp}`)
    setImageKey(prev => prev + 1)
    showSuccess('New background loaded!')
  }

  const handleDownload = async () => {
    if (!previewUrl) return

    setDownloading(true)
    try {
      const response = await fetch(previewUrl)
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `quote-${size}-${Date.now()}.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      showSuccess('Image downloaded!')
    } catch (error) {
      showError('Failed to download image')
    } finally {
      setDownloading(false)
    }
  }

  // Generate Reddit title format (max 300 chars for Reddit)
  const getRedditTitle = () => {
    if (!quoteData) return ''
    const dims = REDDIT_SIZES[size]
    const authorPart = includeAuthor && quoteData.author ? ` ~ ${quoteData.author}` : ''
    const suffix = `${authorPart} [${dims.width}x${dims.height}]`
    // Reserve space for quotes, ellipsis, and suffix (5 = "" + ...)
    const maxContentLength = 300 - suffix.length - 5
    const contentPreview = quoteData.content?.length > maxContentLength
      ? quoteData.content.slice(0, maxContentLength) + '...'
      : quoteData.content
    return `"${contentPreview}"${suffix}`
  }

  const handleCopyTitle = () => {
    const title = getRedditTitle()
    if (title) {
      navigator.clipboard.writeText(title)
      showSuccess('Title copied to clipboard!')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
          Reddit Image Generator
        </h2>
        <p className="text-gray-700 dark:text-gray-300">
          Generate quote images for r/QuotesPorn with Unsplash nature backgrounds
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column - Controls */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 space-y-6">
          {/* Quote URL Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Quote URL
            </label>
            <input
              type="text"
              value={quoteUrl}
              onChange={(e) => setQuoteUrl(e.target.value)}
              placeholder="https://wordcy.com/q/ba8a33ed-4d4f-4c57-9076-72a7bba40297"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Paste a Wordcy quote URL to generate an image
            </p>
          </div>

          {/* Image Size */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Image Size
            </label>
            <select
              value={size}
              onChange={(e) => setSize(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            >
              {Object.entries(REDDIT_SIZES).map(([key, { label }]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>

          {/* Include Author Toggle */}
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Include Author
              </label>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Show author name below the quote
              </p>
            </div>
            <button
              onClick={() => setIncludeAuthor(!includeAuthor)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                includeAuthor ? 'bg-orange-600' : 'bg-gray-300 dark:bg-gray-600'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  includeAuthor ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={handleGenerate}
              disabled={loading || !quoteUrl}
              className="flex-1 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
            >
              {loading ? 'Generating...' : 'Generate Preview'}
            </button>
            <button
              onClick={handleRegenerate}
              disabled={!previewUrl || loading}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              title="Get new background image"
            >
              🔄 New BG
            </button>
          </div>

          {/* Reddit Title */}
          {quoteData && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Reddit Title (click to copy)
              </label>
              <div
                onClick={handleCopyTitle}
                className="p-3 bg-gray-100 dark:bg-gray-700 rounded-lg text-sm text-gray-700 dark:text-gray-300 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors break-words"
              >
                {getRedditTitle()}
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Format: &quot;Quote...&quot; ~ Author [WIDTHxHEIGHT]
              </p>
            </div>
          )}
        </div>

        {/* Right Column - Preview */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              Preview
            </h3>
            {previewUrl && (
              <button
                onClick={handleDownload}
                disabled={downloading}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors font-medium"
              >
                {downloading ? 'Downloading...' : '⬇️ Download'}
              </button>
            )}
          </div>

          {previewUrl ? (
            <div className="relative">
              <img
                key={imageKey}
                src={previewUrl}
                alt="Quote preview"
                className="w-full rounded-lg shadow-lg"
                style={{
                  aspectRatio: `${REDDIT_SIZES[size].width} / ${REDDIT_SIZES[size].height}`,
                  objectFit: 'contain',
                  backgroundColor: '#1a1a1a',
                }}
              />
              <div className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                {REDDIT_SIZES[size].width} × {REDDIT_SIZES[size].height}
              </div>
            </div>
          ) : (
            <div
              className="flex items-center justify-center bg-gray-100 dark:bg-gray-700 rounded-lg"
              style={{ aspectRatio: '1200 / 630' }}
            >
              <p className="text-gray-500 dark:text-gray-400 text-center">
                Paste a quote URL and click<br />&quot;Generate Preview&quot; to see the image
              </p>
            </div>
          )}

          {/* Quote Info */}
          {quoteData && (
            <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <p className="text-sm text-gray-700 dark:text-gray-300 italic mb-2">
                &ldquo;{quoteData.content?.slice(0, 150)}{quoteData.content?.length > 150 ? '...' : ''}&rdquo;
              </p>
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                — {quoteData.author || 'Unknown'}{quoteData.book_title ? `, ${quoteData.book_title}` : ''}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Twitter Tab Component
function TwitterTab({ showSuccess, showError }) {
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
      devError('Error fetching twitter posting data:', error)
      showError('Failed to fetch data')
    } finally {
      setLoadingPosts(false)
      setLoading(false)
    }
  }, [showError])

  useEffect(() => {
    fetchData()
  }, [fetchData])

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
      devError('Error fetching stats:', error)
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
      devError('Error saving config:', error)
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
      devError('Error previewing quote:', error)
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
        fetchData()
        setPreviewQuote(null)
        setEditedTweetText('')
      } else {
        showError(data.message || 'Failed to post tweet')
      }
    } catch (error) {
      devError('Error posting tweet:', error)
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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  return (
    <>
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Total Posts</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalPosts}</p>
            </div>
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-full">
              <XIcon className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">This Week</p>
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
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Success Rate</p>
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
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Queue Size</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.queueSize}</p>
              <p className="text-xs text-gray-700 dark:text-gray-300 mt-1">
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
              <p className="text-xs text-gray-700 dark:text-gray-300">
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
              <option value="crawled">Crawled Quotes Only</option>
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
            <p className="text-xs text-gray-700 dark:text-gray-300 mt-1">
              Hashtags to append to each tweet (leave empty for no hashtags)
            </p>
          </div>

          {/* Schedule Times */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Schedule Times ({config.timezone})
            </label>
            <p className="text-xs text-gray-700 dark:text-gray-300 mb-2">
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
                    : 'text-gray-700 dark:text-gray-300'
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
              <p className="mt-2 text-xs text-gray-700 dark:text-gray-300">
                You can edit the content above before posting.
              </p>
            </div>
          )}

          {!previewQuote && (
            <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-8 border border-gray-200 dark:border-gray-700 text-center">
              <p className="text-gray-700 dark:text-gray-300">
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
          <p className="text-gray-700 dark:text-gray-300 text-center py-8">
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
                    <td className="py-3 px-2 text-sm text-gray-700 dark:text-gray-300">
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
                    <td className="py-3 px-2 text-center text-sm text-gray-700 dark:text-gray-300">
                      {post.impressions != null ? post.impressions.toLocaleString() : '-'}
                    </td>
                    <td className="py-3 px-2 text-center text-sm text-gray-700 dark:text-gray-300">
                      {post.likes != null ? post.likes.toLocaleString() : '-'}
                    </td>
                    <td className="py-3 px-2 text-center text-sm text-gray-700 dark:text-gray-300">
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
    </>
  )
}

// Pinterest Tab Component
function PinterestTab({ showSuccess, showError }) {
  const searchParams = useSearchParams()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [posting, setPosting] = useState(false)
  const [previewing, setPreviewing] = useState(false)
  const [fetchingBoards, setFetchingBoards] = useState(false)
  const [disconnecting, setDisconnecting] = useState(false)

  const [connectionStatus, setConnectionStatus] = useState({
    isConnected: false,
    isTokenValid: false,
    tokenExpiry: null,
    scopes: []
  })

  const [config, setConfig] = useState({
    enabled: false,
    schedule_times: ['09:00', '14:00', '19:00'],
    quote_source: 'both',
    timezone: 'Asia/Ho_Chi_Minh',
    board_id: null,
    board_name: null,
    default_hashtags: '#BookQuotes #Reading #Literature',
    image_template: 'editorial'
  })

  const [stats, setStats] = useState({
    totalPosts: 0,
    postsThisWeek: 0,
    successRate: 100,
    queueSize: 0,
    userQuotesQueue: 0,
    crawledQuotesQueue: 0
  })

  const [boards, setBoards] = useState([])
  const [recentPosts, setRecentPosts] = useState([])
  const [loadingPosts, setLoadingPosts] = useState(true)
  const [previewPin, setPreviewPin] = useState(null)
  const [editedPinTitle, setEditedPinTitle] = useState('')
  const [editedPinDescription, setEditedPinDescription] = useState('')

  const fetchData = useCallback(async () => {
    setLoadingPosts(true)
    try {
      const response = await fetch('/api/admin/pinterest-posting')
      const data = await response.json()

      if (data.success) {
        setConnectionStatus(data.connectionStatus)
        setConfig(data.config)
        setStats(data.stats)
        setRecentPosts(data.recentPosts || [])
      } else {
        showError(data.error || 'Failed to fetch data')
      }
    } catch (error) {
      devError('Error fetching pinterest posting data:', error)
      showError('Failed to fetch data')
    } finally {
      setLoadingPosts(false)
      setLoading(false)
    }
  }, [showError])

  useEffect(() => {
    fetchData()

    // Check for OAuth callback messages
    const pinterestSuccess = searchParams.get('pinterest_success')
    const pinterestError = searchParams.get('pinterest_error')
    const pinterestUser = searchParams.get('pinterest_user')

    if (pinterestSuccess === 'true') {
      showSuccess(`Pinterest connected successfully${pinterestUser ? ` as ${pinterestUser}` : ''}!`)
      // Clean up URL params
      window.history.replaceState({}, '', '/admin/twitter-posting?tab=pinterest')
    } else if (pinterestError) {
      showError(`Pinterest error: ${decodeURIComponent(pinterestError)}`)
      window.history.replaceState({}, '', '/admin/twitter-posting?tab=pinterest')
    }
  }, [fetchData, searchParams, showSuccess, showError])

  const handleConnect = () => {
    window.location.href = '/api/admin/pinterest-auth'
  }

  const handleDisconnect = async () => {
    if (!confirm('Are you sure you want to disconnect Pinterest? This will disable auto-posting.')) {
      return
    }

    setDisconnecting(true)
    try {
      const response = await fetch('/api/admin/pinterest-auth', {
        method: 'DELETE'
      })
      const data = await response.json()

      if (data.success) {
        showSuccess('Pinterest disconnected')
        fetchData()
      } else {
        showError(data.error || 'Failed to disconnect')
      }
    } catch (error) {
      devError('Error disconnecting Pinterest:', error)
      showError('Failed to disconnect')
    } finally {
      setDisconnecting(false)
    }
  }

  const handleFetchBoards = async () => {
    setFetchingBoards(true)
    try {
      const response = await fetch('/api/admin/pinterest-posting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'fetch_boards' })
      })
      const data = await response.json()

      if (data.success) {
        setBoards(data.boards || [])
        showSuccess(`Found ${data.boards?.length || 0} boards`)
      } else {
        showError(data.message || 'Failed to fetch boards')
      }
    } catch (error) {
      devError('Error fetching boards:', error)
      showError('Failed to fetch boards')
    } finally {
      setFetchingBoards(false)
    }
  }

  const handleSaveConfig = async () => {
    setSaving(true)
    try {
      const response = await fetch('/api/admin/pinterest-posting', {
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
      devError('Error saving config:', error)
      showError('Failed to save config')
    } finally {
      setSaving(false)
    }
  }

  const handlePreview = async () => {
    setPreviewing(true)
    setPreviewPin(null)
    try {
      const response = await fetch('/api/admin/pinterest-posting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'preview',
          // Pass current UI config values so preview reflects unsaved changes
          previewTemplate: config.image_template,
          previewShape: config.image_shape,
          previewFont: config.image_font
        })
      })
      const data = await response.json()

      if (data.success) {
        setPreviewPin(data)
        setEditedPinTitle(data.pinTitle)
        setEditedPinDescription(data.pinDescription)
      } else {
        showError(data.message || 'No quotes available')
      }
    } catch (error) {
      devError('Error previewing quote:', error)
      showError('Failed to preview quote')
    } finally {
      setPreviewing(false)
    }
  }

  const handlePostNow = async () => {
    if (!confirm('Are you sure you want to post this pin to Pinterest now?')) {
      return
    }

    setPosting(true)
    try {
      const response = await fetch('/api/admin/pinterest-posting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'post',
          customTitle: editedPinTitle || undefined,
          customDescription: editedPinDescription || undefined,
          quoteId: previewPin?.quote?.id,
          quoteSource: previewPin?.quote?.source
        })
      })
      const data = await response.json()

      if (data.success) {
        showSuccess('Pin posted successfully!')
        fetchData()
        setPreviewPin(null)
        setEditedPinTitle('')
        setEditedPinDescription('')
      } else {
        showError(data.message || 'Failed to post pin')
      }
    } catch (error) {
      devError('Error posting pin:', error)
      showError('Failed to post pin')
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

  const handleBoardSelect = (boardId) => {
    const selectedBoard = boards.find(b => b.id === boardId)
    setConfig({
      ...config,
      board_id: boardId,
      board_name: selectedBoard?.name || null
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-red-500"></div>
      </div>
    )
  }

  return (
    <>
      {/* Connection Status */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={`p-3 rounded-full ${connectionStatus.isConnected ? 'bg-green-100 dark:bg-green-900' : 'bg-gray-100 dark:bg-gray-700'}`}>
              <PinterestIcon className={`w-6 h-6 ${connectionStatus.isConnected ? 'text-red-600' : 'text-gray-400'}`} />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Pinterest Connection
              </h3>
              <p className="text-sm text-gray-700 dark:text-gray-300">
                {connectionStatus.isConnected
                  ? connectionStatus.isTokenValid
                    ? `Connected • Token expires ${new Date(connectionStatus.tokenExpiry).toLocaleDateString()}`
                    : 'Connected but token expired - please reconnect'
                  : 'Not connected - click Connect to authorize Pinterest'}
              </p>
            </div>
          </div>
          <div>
            {connectionStatus.isConnected ? (
              <button
                onClick={handleDisconnect}
                disabled={disconnecting}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {disconnecting ? 'Disconnecting...' : 'Disconnect'}
              </button>
            ) : (
              <button
                onClick={handleConnect}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
              >
                Connect Pinterest
              </button>
            )}
          </div>
        </div>
      </div>

      {!connectionStatus.isConnected ? (
        <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-12 border border-gray-200 dark:border-gray-700 text-center">
          <PinterestIcon className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            Connect Pinterest to Get Started
          </h3>
          <p className="text-gray-700 dark:text-gray-300 mb-6">
            Authorize your Pinterest Business account to enable automated quote posting.
          </p>
          <button
            onClick={handleConnect}
            className="px-6 py-3 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
          >
            Connect Pinterest Account
          </button>
        </div>
      ) : (
        <>
          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Total Pins</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalPosts}</p>
                </div>
                <div className="p-3 bg-red-100 dark:bg-red-900 rounded-full">
                  <PinterestIcon className="w-6 h-6 text-red-600 dark:text-red-400" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">This Week</p>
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
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Success Rate</p>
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
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Queue Size</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.queueSize}</p>
                  <p className="text-xs text-gray-700 dark:text-gray-300 mt-1">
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

              {/* Board Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Pinterest Board
                </label>
                <div className="flex gap-2">
                  <select
                    value={config.board_id || ''}
                    onChange={(e) => handleBoardSelect(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-red-500"
                  >
                    <option value="">Select a board...</option>
                    {boards.map(board => (
                      <option key={board.id} value={board.id}>{board.name}</option>
                    ))}
                  </select>
                  <button
                    onClick={handleFetchBoards}
                    disabled={fetchingBoards}
                    className="px-3 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50"
                    title="Refresh boards list"
                  >
                    {fetchingBoards ? '...' : '↻'}
                  </button>
                </div>
                {config.board_name && (
                  <p className="text-xs text-gray-700 dark:text-gray-300 mt-1">
                    Currently selected: {config.board_name}
                  </p>
                )}
              </div>

              {/* Enable Toggle */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Auto-posting
                  </label>
                  <p className="text-xs text-gray-700 dark:text-gray-300">
                    Enable scheduled posting to Pinterest
                  </p>
                </div>
                <button
                  onClick={() => setConfig({ ...config, enabled: !config.enabled })}
                  disabled={!config.board_id}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50 ${
                    config.enabled ? 'bg-red-600' : 'bg-gray-300 dark:bg-gray-600'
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
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-red-500"
                >
                  <option value="both">Both (User + Crawled)</option>
                  <option value="quotes">User Quotes Only</option>
                  <option value="crawled">Crawled Quotes Only</option>
                </select>
              </div>

              {/* Image Template */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Image Template
                </label>
                <select
                  value={config.image_template || 'editorial'}
                  onChange={(e) => setConfig({ ...config, image_template: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-red-500"
                >
                  <option value="editorial">Editorial (Classic magazine style)</option>
                  <option value="gradient">Gradient (Modern accent card)</option>
                  <option value="book-hero">Book Hero (Large cover focus)</option>
                </select>
                <p className="text-xs text-gray-700 dark:text-gray-300 mt-1">
                  Choose the visual style for Pinterest pin images
                </p>
              </div>

              {/* Image Shape */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Image Shape
                </label>
                <select
                  value={config.image_shape || 'portrait'}
                  onChange={(e) => setConfig({ ...config, image_shape: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-red-500"
                >
                  <option value="portrait">Portrait 9:16 (1080×1920) - Best for Pinterest</option>
                  <option value="square">Square 1:1 (1080×1080) - Instagram style</option>
                  <option value="landscape">Landscape 16:9 (1200×675) - Twitter/Threads style</option>
                </select>
                <p className="text-xs text-gray-700 dark:text-gray-300 mt-1">
                  Choose the aspect ratio for Pinterest pin images
                </p>
              </div>

              {/* Image Font */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Font Style
                </label>
                <FontSelect
                  fonts={IMAGE_FONTS}
                  value={config.image_font || 'Merriweather'}
                  onChange={(value) => setConfig({ ...config, image_font: value })}
                />
                <p className="text-xs text-gray-700 dark:text-gray-300 mt-1">
                  Choose the font style for quote text in images
                </p>
              </div>

              {/* Hashtags */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Hashtags
                </label>
                <input
                  type="text"
                  value={config.default_hashtags || ''}
                  onChange={(e) => setConfig({ ...config, default_hashtags: e.target.value })}
                  placeholder="#BookQuotes #Reading"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-red-500"
                />
              </div>

              {/* Schedule Times */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Schedule Times ({config.timezone})
                </label>
                <div className="space-y-2">
                  {config.schedule_times.map((time, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <select
                        value={time}
                        onChange={(e) => handleScheduleTimeChange(index, e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-red-500"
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
                    className="mt-2 text-sm text-red-600 dark:text-red-400 hover:underline"
                  >
                    + Add time slot
                  </button>
                )}
              </div>

              <button
                onClick={handleSaveConfig}
                disabled={saving}
                className="w-full px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
                  disabled={previewing || !config.board_id}
                  className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
                >
                  {previewing ? 'Loading...' : 'Preview Next Pin'}
                </button>
                <button
                  onClick={handlePostNow}
                  disabled={posting || !previewPin || !config.board_id}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {posting ? 'Posting...' : 'Post Now'}
                </button>
              </div>

              {/* Preview Panel */}
              {previewPin && (
                <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Title: {editedPinTitle.length}/100 chars
                    </span>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      previewPin.quote?.source === 'quotes'
                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                        : 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
                    }`}>
                      {previewPin.quote?.source === 'quotes' ? 'User Quote' : 'Crawled'}
                    </span>
                  </div>
                  <input
                    type="text"
                    value={editedPinTitle}
                    onChange={(e) => setEditedPinTitle(e.target.value)}
                    maxLength={100}
                    className="w-full px-3 py-2 text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md mb-3 focus:ring-2 focus:ring-red-500 focus:border-red-500"
                    placeholder="Pin title..."
                  />
                  <div className="mb-2">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Description: {editedPinDescription.length}/800 chars
                    </span>
                  </div>
                  <textarea
                    value={editedPinDescription}
                    onChange={(e) => setEditedPinDescription(e.target.value)}
                    maxLength={800}
                    className="w-full h-32 px-3 py-2 text-sm font-mono text-gray-900 dark:text-white bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md resize-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                    placeholder="Pin description..."
                  />
                  {previewPin.imageUrl && (
                    <div className="mt-3">
                      <p className="text-xs text-gray-700 dark:text-gray-300 mb-2">Image Preview:</p>
                      <a href={previewPin.imageUrl} target="_blank" rel="noopener noreferrer" className="text-red-600 dark:text-red-400 text-xs hover:underline">
                        View generated image →
                      </a>
                    </div>
                  )}
                </div>
              )}

              {!previewPin && (
                <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-8 border border-gray-200 dark:border-gray-700 text-center">
                  <p className="text-gray-700 dark:text-gray-300">
                    {config.board_id
                      ? 'Click "Preview Next Pin" to see what will be posted'
                      : 'Select a board first to preview and post pins'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Recent Posts */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">Recent Pins</h2>

            {loadingPosts ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-red-500"></div>
              </div>
            ) : recentPosts.length === 0 ? (
              <p className="text-gray-700 dark:text-gray-300 text-center py-8">
                No pins yet. Use &quot;Post Now&quot; to create your first pin.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left py-3 px-2 font-medium text-gray-900 dark:text-white">Title</th>
                      <th className="text-left py-3 px-2 font-medium text-gray-900 dark:text-white">Source</th>
                      <th className="text-left py-3 px-2 font-medium text-gray-900 dark:text-white">Posted</th>
                      <th className="text-left py-3 px-2 font-medium text-gray-900 dark:text-white">Status</th>
                      <th className="text-center py-3 px-2 font-medium text-gray-900 dark:text-white" title="Saves">Saves</th>
                      <th className="text-center py-3 px-2 font-medium text-gray-900 dark:text-white" title="Clicks">Clicks</th>
                      <th className="text-left py-3 px-2 font-medium text-gray-900 dark:text-white">Link</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentPosts.map((post) => (
                      <tr key={post.id} className="border-b border-gray-100 dark:border-gray-700/50">
                        <td className="py-3 px-2">
                          <p className="text-sm text-gray-900 dark:text-white truncate max-w-xs" title={post.pin_title}>
                            {post.pin_title?.substring(0, 50) || 'N/A'}...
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
                        <td className="py-3 px-2 text-sm text-gray-700 dark:text-gray-300">
                          {formatTimeAgo(post.posted_at)}
                        </td>
                        <td className="py-3 px-2">
                          {post.error_message ? (
                            <span className="inline-flex items-center text-red-600 dark:text-red-400" title={post.error_message}>
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </span>
                          ) : post.pin_id ? (
                            <span className="inline-flex items-center text-green-600 dark:text-green-400">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="py-3 px-2 text-center text-sm text-gray-700 dark:text-gray-300">
                          {post.saves != null ? post.saves.toLocaleString() : '-'}
                        </td>
                        <td className="py-3 px-2 text-center text-sm text-gray-700 dark:text-gray-300">
                          {post.clicks != null ? post.clicks.toLocaleString() : '-'}
                        </td>
                        <td className="py-3 px-2">
                          {post.pin_url ? (
                            <a
                              href={post.pin_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-red-600 dark:text-red-400 hover:underline text-sm"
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
        </>
      )}
    </>
  )
}

// Main Page Component
export default function SocialPostingPage() {
  const { user } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { showSuccess, showError } = useToast()

  // Initialize tab from URL param - avoids setState in effect
  const tabParam = searchParams.get('tab')
  const initialTab = ['twitter', 'pinterest', 'reddit'].includes(tabParam) ? tabParam : 'twitter'
  const [activeTab, setActiveTab] = useState(initialTab)

  // Compute loading state from user - avoids setState in effect
  const loading = !user

  useEffect(() => {
    if (!user) {
      router.push('/auth/login')
      return
    }

    if (!isAdmin(user.email)) {
      router.push('/dashboard')
      return
    }
  }, [user, router])

  const handleTabChange = (tab) => {
    setActiveTab(tab)
    // Update URL without refresh
    const url = new URL(window.location.href)
    url.searchParams.set('tab', tab)
    window.history.replaceState({}, '', url.toString())
  }

  if (!user || !isAdmin(user.email)) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
          <p className="text-gray-700 dark:text-gray-300 mb-4">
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
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Social Posting</h1>
              <p className="text-gray-700 dark:text-gray-300 mt-2">
                Manage automated quote posting to social platforms
              </p>
            </div>
            <Link
              href="/admin"
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
            >
              ← Back to Admin
            </Link>
          </div>

          {/* Tab Navigation */}
          <div className="flex border-b border-gray-200 dark:border-gray-700 mb-8">
            <button
              onClick={() => handleTabChange('twitter')}
              className={`flex items-center gap-2 px-6 py-3 font-medium transition-colors ${
                activeTab === 'twitter'
                  ? 'border-b-2 border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <XIcon className="w-5 h-5" />
              Twitter/X
            </button>
            <button
              onClick={() => handleTabChange('pinterest')}
              className={`flex items-center gap-2 px-6 py-3 font-medium transition-colors ${
                activeTab === 'pinterest'
                  ? 'border-b-2 border-red-500 text-red-600 dark:text-red-400'
                  : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <PinterestIcon className="w-5 h-5" />
              Pinterest
            </button>
            <button
              onClick={() => handleTabChange('reddit')}
              className={`flex items-center gap-2 px-6 py-3 font-medium transition-colors ${
                activeTab === 'reddit'
                  ? 'border-b-2 border-orange-500 text-orange-600 dark:text-orange-400'
                  : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <RedditIcon className="w-5 h-5" />
              Reddit
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === 'twitter' && (
            <TwitterTab showSuccess={showSuccess} showError={showError} />
          )}
          {activeTab === 'pinterest' && (
            <PinterestTab showSuccess={showSuccess} showError={showError} />
          )}
          {activeTab === 'reddit' && (
            <RedditTab showSuccess={showSuccess} showError={showError} />
          )}
        </div>
      </div>
    </div>
  )
}
