'use client'

import { useState, useEffect } from 'react'
import { devError } from '@/lib/utils'

// Skeleton component for loading state - supports light/dark variants
const QuoteSkeleton = ({ variant = 'dark' }) => {
  const isLight = variant === 'light'

  return (
    <div className={`mb-8 lg:mb-12 p-6 backdrop-blur-sm rounded-lg animate-pulse ${
      isLight
        ? 'bg-amber-100/50 border border-amber-200/50'
        : 'bg-white/10 border border-white/20'
    }`}>
      <div className="space-y-3 mb-4">
        <div className={`h-5 rounded w-full ${isLight ? 'bg-amber-200/60' : 'bg-white/20'}`}></div>
        <div className={`h-5 rounded w-11/12 ${isLight ? 'bg-amber-200/60' : 'bg-white/20'}`}></div>
        <div className={`h-5 rounded w-3/4 ${isLight ? 'bg-amber-200/60' : 'bg-white/20'}`}></div>
      </div>
      <div className="space-y-2">
        <div className={`h-4 rounded w-32 ${isLight ? 'bg-amber-200/50' : 'bg-white/15'}`}></div>
        <div className={`h-3 rounded w-40 ${isLight ? 'bg-amber-200/40' : 'bg-white/10'}`}></div>
      </div>
    </div>
  )
}

export default function RandomQuote({ variant = 'dark' }) {
  const [quote, setQuote] = useState(null)
  const [loading, setLoading] = useState(true)
  const isLight = variant === 'light'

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
    return <QuoteSkeleton variant={variant} />
  }

  if (!quote) {
    return null
  }

  return (
    <div className={`mb-8 lg:mb-12 p-6 backdrop-blur-sm rounded-lg ${
      isLight
        ? 'bg-amber-100/50 border border-amber-200/50'
        : 'bg-white/10 border border-white/20'
    }`}>
      <blockquote className={`text-lg md:text-xl font-light mb-4 leading-relaxed italic ${
        isLight ? 'text-gray-800' : 'text-white'
      }`}>
        &ldquo;{quote.content}&rdquo;
      </blockquote>
      <div className={`text-sm md:text-base ${isLight ? 'text-gray-700' : 'text-white/80'}`}>
        <div className="font-semibold">{quote.author}</div>
        <div className={`text-xs md:text-sm ${isLight ? 'text-gray-500' : 'opacity-75'}`}>{quote.book_title}</div>
      </div>
    </div>
  )
}
