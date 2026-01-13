'use client'

import { useState, useEffect } from 'react'
import { devError } from '@/lib/utils'

// Skeleton component for loading state - matches vertical card layout
const QuoteSkeleton = () => (
  <div className="mb-8 lg:mb-12 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden animate-pulse">
    {/* Gradient header skeleton */}
    <div className="relative h-24 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-600 dark:to-gray-700">
      <div className="absolute bottom-0 left-4">
        <div className="w-[60px] h-[90px] bg-gray-300 dark:bg-gray-500 rounded shadow-lg"></div>
      </div>
    </div>
    {/* Content skeleton */}
    <div className="p-5 pt-8">
      <div className="space-y-3 mb-4">
        <div className="h-4 bg-gray-200 dark:bg-gray-600 rounded w-full"></div>
        <div className="h-4 bg-gray-200 dark:bg-gray-600 rounded w-5/6"></div>
        <div className="h-4 bg-gray-200 dark:bg-gray-600 rounded w-4/6"></div>
      </div>
      <div className="space-y-2">
        <div className="h-3 bg-gray-200 dark:bg-gray-600 rounded w-32"></div>
        <div className="h-3 bg-gray-200 dark:bg-gray-600 rounded w-24"></div>
      </div>
    </div>
  </div>
)

export default function RandomQuote() {
  const [quote, setQuote] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchQuote() {
      try {
        const response = await fetch('/api/auth-quotes')
        const data = await response.json()

        if (data.quotes && data.quotes.length > 0) {
          // Pick one random quote from the returned pool
          const randomIndex = Math.floor(Math.random() * data.quotes.length)
          setQuote(data.quotes[randomIndex])
        }
      } catch (error) {
        devError('Failed to fetch quote:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchQuote()
  }, [])

  if (loading) {
    return <QuoteSkeleton />
  }

  if (!quote) {
    return null
  }

  return (
    <div className="mb-8 lg:mb-12 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      {/* Gradient header with book cover */}
      <div className="relative h-24 bg-gradient-to-r from-amber-200 to-orange-100 dark:from-gray-700 dark:to-gray-600 rounded-t-lg">
        {quote.book_cover_url && (
          <div className="absolute bottom-0 left-4">
            <img
              src={quote.book_cover_url}
              alt={quote.book_title}
              className="w-[60px] h-[90px] object-cover rounded shadow-lg"
            />
          </div>
        )}
      </div>

      {/* Quote content */}
      <div className="p-5 pt-8">
        <blockquote className="text-base italic text-gray-900 dark:text-white mb-4 leading-relaxed">
          &ldquo;{quote.content}&rdquo;
        </blockquote>
        <div className="text-sm text-gray-700 dark:text-gray-300">
          <div className="font-medium">{quote.book_title}</div>
          <div>by {quote.author}</div>
        </div>
      </div>
    </div>
  )
}
