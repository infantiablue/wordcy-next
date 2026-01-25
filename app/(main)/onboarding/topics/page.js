'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/auth-provider'
import { useToast } from '@/hooks/useToast'
import { TopicSelector } from '@/components/topic-selector'
import { LoadingSpinner } from '@/components/skeletons/loading-spinner'
import { devError } from '@/lib/utils'
import Link from 'next/link'

export default function TopicsOnboardingPage() {
  const { user, profile, loading: authLoading, refreshProfile } = useAuth()
  const { showSuccess, showError } = useToast()
  const router = useRouter()

  const [topics, setTopics] = useState([])
  const [selectedTopics, setSelectedTopics] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Redirect if already seeded or not logged in
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/auth/login')
    }
    if (!authLoading && profile?.onboarding_quotes_seeded) {
      router.replace('/dashboard')
    }
  }, [authLoading, user, profile?.onboarding_quotes_seeded, router])

  // Fetch topics on mount
  useEffect(() => {
    const fetchTopics = async () => {
      try {
        const response = await fetch('/api/topics?limit=12')
        if (response.ok) {
          const data = await response.json()
          setTopics(data.topics || [])
        }
      } catch (error) {
        devError('Error fetching topics:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchTopics()
  }, [])

  // Handle continue with selected topics
  const handleContinue = async () => {
    if (selectedTopics.length === 0) {
      showError('Please select at least one topic')
      return
    }

    setSaving(true)

    try {
      const response = await fetch('/api/onboarding/seed-quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topics: selectedTopics })
      })

      const data = await response.json()

      if (!response.ok) {
        showError(data.error || 'Failed to set up your collection')
        return
      }

      if (data.seeded > 0) {
        showSuccess(`Added ${data.seeded} quotes to your collection!`)
      } else {
        showSuccess('Your preferences have been saved!')
      }

      await refreshProfile()
      router.push('/dashboard')
    } catch (error) {
      devError('Error seeding quotes:', error)
      showError('Something went wrong. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  // Handle skip
  const handleSkip = () => {
    router.push('/dashboard')
  }

  // Show loading state while checking auth
  if (authLoading || loading) {
    return <LoadingSpinner message="Loading..." />
  }

  // Show sign in prompt if not logged in
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center max-w-md mx-auto">
          <p className="text-gray-700 dark:text-gray-300">Redirecting to login...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        {/* Card */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-500/25">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              What interests you?
            </h1>
            <p className="text-gray-700 dark:text-gray-300">
              Pick your favorite topics and we&apos;ll add some great quotes to get you started
            </p>
          </div>

          {/* Topic Selector */}
          <div className="mb-8">
            {topics.length > 0 ? (
              <TopicSelector
                topics={topics}
                selectedTopics={selectedTopics}
                onSelectionChange={setSelectedTopics}
                minSelection={1}
                maxSelection={3}
              />
            ) : (
              <div className="text-center py-8 text-gray-700 dark:text-gray-300">
                No topics available at the moment.
              </div>
            )}
          </div>

          {/* Info box */}
          <div className="mb-6 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
            <p className="text-sm text-amber-800 dark:text-amber-200">
              We&apos;ll add up to 5 highly-rated quotes from your selected topics to your collection.
            </p>
          </div>

          {/* Buttons */}
          <div className="space-y-3">
            <button
              onClick={handleContinue}
              disabled={selectedTopics.length === 0 || saving}
              className="w-full px-6 py-3 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-lg
                       hover:from-amber-700 hover:to-orange-700 disabled:opacity-50 disabled:cursor-not-allowed
                       transition-all duration-200 font-medium shadow-lg shadow-amber-500/25
                       hover:shadow-amber-500/40 disabled:hover:shadow-amber-500/25"
            >
              {saving ? 'Setting up...' : 'Continue'}
            </button>

            <button
              onClick={handleSkip}
              disabled={saving}
              className="w-full px-6 py-3 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white
                       transition-colors font-medium cursor-pointer disabled:opacity-50"
            >
              Skip for now
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
