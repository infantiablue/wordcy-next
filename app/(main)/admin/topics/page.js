'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/components/auth-provider'
import { isAdmin } from '@/lib/admin'
import { useRouter } from 'next/navigation'
import { useToast } from '@/hooks/useToast'
import { useAiSettings } from '@/hooks/useAiSettings'
import { getTopicDisplayName } from '@/lib/constants/topics'
import { AiSettingsCard } from '@/components/admin/ai-settings-card'
import { LoadingSpinner } from '@/components/skeletons/loading-spinner'

export default function AdminTopicsPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const { showSuccess, showError } = useToast()
  const { aiModel, setAiModel, reasoningEffort, setReasoningEffort, reasoningEffortSupported, savingModel, fetchAiSettings, saveModel } = useAiSettings()

  const [stats, setStats] = useState({ total: 0, categorized: 0, uncategorized: 0, progress: 0 })
  const [recentCategorizations, setRecentCategorizations] = useState([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [batchSize, setBatchSize] = useState(50)

  // Auth check
  useEffect(() => {
    if (!authLoading && (!user || !isAdmin(user.email))) {
      router.push('/dashboard')
    }
  }, [user, authLoading, router])

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/categorize-quotes')
      if (!res.ok) throw new Error('Failed to fetch stats')
      const data = await res.json()
      setStats(data.stats)
      setRecentCategorizations(data.recentCategorizations || [])
    } catch (error) {
      showError('Failed to load categorization stats')
    } finally {
      setLoading(false)
    }
  }, [showError])

  // Fetch stats and AI settings
  useEffect(() => {
    if (user && isAdmin(user.email)) {
      fetchStats()
      fetchAiSettings()
    }
  }, [user, fetchStats, fetchAiSettings])

  const handleStartCategorization = async () => {
    setProcessing(true)
    try {
      const res = await fetch('/api/admin/categorize-quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batchSize }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Failed to categorize')
      }

      const data = await res.json()
      showSuccess(`Processed ${data.processed} quotes: ${data.successful} successful, ${data.failed} failed`)
      await fetchStats()
    } catch (error) {
      showError(error.message)
    } finally {
      setProcessing(false)
    }
  }

  const handleRecategorize = async (quoteId) => {
    try {
      const res = await fetch('/api/admin/categorize-quotes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quoteId }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Failed to re-categorize')
      }

      showSuccess('Quote re-categorized')
      await fetchStats()
    } catch (error) {
      showError(error.message)
    }
  }

  if (authLoading || loading) {
    return <LoadingSpinner />
  }

  if (!user || !isAdmin(user.email)) {
    return null
  }

  return (
    <div className="min-h-screen py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Topic Categorization
              </h1>
              <p className="text-gray-700 dark:text-gray-300 mt-1">
                AI-powered quote categorization for programmatic SEO
              </p>
            </div>
          </div>

          {/* AI Settings */}
          <AiSettingsCard
            aiModel={aiModel}
            setAiModel={setAiModel}
            reasoningEffort={reasoningEffort}
            setReasoningEffort={setReasoningEffort}
            reasoningEffortSupported={reasoningEffortSupported}
            savingModel={savingModel}
            saveModel={saveModel}
            helperText="Select the OpenAI model and reasoning effort for quote categorization."
          />

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
              <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.total}</p>
              <p className="text-sm text-gray-700 dark:text-gray-300">Total Quotes</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
              <p className="text-3xl font-bold text-green-600">{stats.categorized}</p>
              <p className="text-sm text-gray-700 dark:text-gray-300">Categorized</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
              <p className="text-3xl font-bold text-amber-600">{stats.uncategorized}</p>
              <p className="text-sm text-gray-700 dark:text-gray-300">Uncategorized</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
              <p className="text-3xl font-bold text-blue-600">{stats.progress}%</p>
              <p className="text-sm text-gray-700 dark:text-gray-300">Progress</p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Categorization Progress
              </h2>
              <span className="text-sm text-gray-700 dark:text-gray-300">
                {stats.categorized} / {stats.total} quotes
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4 mb-4">
              <div
                className="bg-gradient-to-r from-amber-500 to-amber-700 h-4 rounded-full transition-all duration-500"
                style={{ width: `${stats.progress}%` }}
              />
            </div>

            {/* Batch Controls */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <label htmlFor="batchSize" className="text-sm text-gray-700 dark:text-gray-300">
                  Batch size:
                </label>
                <select
                  id="batchSize"
                  value={batchSize}
                  onChange={(e) => setBatchSize(Number(e.target.value))}
                  className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                  disabled={processing}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
              <button
                onClick={handleStartCategorization}
                disabled={processing || stats.uncategorized === 0}
                className="px-4 py-2 bg-amber-700 text-white rounded-lg hover:bg-amber-800 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {processing && (
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                )}
                {processing ? 'Processing...' : 'Start Categorization'}
              </button>
            </div>

            {stats.uncategorized === 0 && (
              <p className="text-green-600 dark:text-green-400 text-sm mt-4">
                All quotes have been categorized.
              </p>
            )}
          </div>

          {/* Recent Categorizations */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Recent Categorizations
              </h2>
            </div>

            {recentCategorizations.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-700 dark:text-gray-300">
                  No categorized quotes yet. Start categorization to see results here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200 dark:divide-gray-700">
                {recentCategorizations.map((quote) => (
                  <div key={quote.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="text-gray-900 dark:text-white text-sm line-clamp-2 mb-2">
                          &ldquo;{quote.content}&rdquo;
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                          — {quote.books?.author}, <em>{quote.books?.title}</em>
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          {/* Primary topic badge */}
                          {quote.primary_topic && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                              {getTopicDisplayName(quote.primary_topic)}
                            </span>
                          )}
                          {/* Additional topics */}
                          {quote.topics?.filter(t => t !== quote.primary_topic).map((topic) => (
                            <span
                              key={topic}
                              className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
                            >
                              {getTopicDisplayName(topic)}
                            </span>
                          ))}
                          {/* Emotions */}
                          {quote.emotions?.map((emotion) => (
                            <span
                              key={emotion}
                              className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                            >
                              {emotion}
                            </span>
                          ))}
                        </div>
                      </div>
                      <button
                        onClick={() => handleRecategorize(quote.id)}
                        className="text-xs text-gray-500 hover:text-amber-700 dark:hover:text-amber-300 whitespace-nowrap"
                        title="Re-categorize this quote"
                      >
                        Re-categorize
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
