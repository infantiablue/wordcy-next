'use client'

import { useState, useEffect } from 'react'

// Gradient presets from actual Zen Mode
const gradients = [
  'from-indigo-900 via-purple-900 to-slate-900',
  'from-slate-900 via-purple-900 to-slate-900',
  'from-gray-900 via-slate-800 to-gray-900',
  'from-cyan-900 via-blue-900 to-slate-900',
  'from-slate-800 via-slate-700 to-slate-900',
  'from-indigo-950 via-slate-900 to-indigo-950',
  'from-teal-900 via-slate-900 to-teal-900',
]

export function ZenModePreview({ quotes }) {
  const [currentQuoteIndex, setCurrentQuoteIndex] = useState(0)
  const [currentGradientIndex, setCurrentGradientIndex] = useState(0)
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    if (!quotes || quotes.length === 0) return

    let timeoutId = null

    // Rotate quotes every 6 seconds
    const quoteInterval = setInterval(() => {
      setIsVisible(false)
      timeoutId = setTimeout(() => {
        setCurrentQuoteIndex((prev) => (prev + 1) % quotes.length)
        setIsVisible(true)
      }, 500)
    }, 6000)

    // Rotate gradients every 10 seconds
    const gradientInterval = setInterval(() => {
      setCurrentGradientIndex((prev) => (prev + 1) % gradients.length)
    }, 10000)

    return () => {
      clearInterval(quoteInterval)
      clearInterval(gradientInterval)
      if (timeoutId) clearTimeout(timeoutId)
    }
  }, [quotes])

  if (!quotes || quotes.length === 0) {
    return (
      <div className={`absolute inset-0 bg-gradient-to-br ${gradients[0]} flex items-center justify-center`}>
        <p className="text-white/60 text-lg">Discover quotes in Zen Mode</p>
      </div>
    )
  }

  const currentQuote = quotes[currentQuoteIndex]

  return (
    <div
      className={`absolute inset-0 bg-gradient-to-br ${gradients[currentGradientIndex]} transition-all duration-1000 flex items-center justify-center p-6 md:p-10`}
    >
      {/* Ambient overlay */}
      <div className="absolute inset-0 bg-black/20" />

      {/* Quote content */}
      <div
        className={`relative z-10 text-center max-w-lg transition-opacity duration-500 ${
          isVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <blockquote className="text-white text-lg md:text-xl lg:text-2xl font-serif italic leading-relaxed mb-6">
          &ldquo;{currentQuote.content.length > 150
            ? currentQuote.content.substring(0, 150) + '...'
            : currentQuote.content}&rdquo;
        </blockquote>

        <div className="text-white/80">
          <p className="font-medium">{currentQuote.author}</p>
          <p className="text-sm text-white/60">{currentQuote.book_title}</p>
        </div>
      </div>

      {/* Decorative elements */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 text-white/40 text-xs">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span>Auto-playing</span>
      </div>
    </div>
  )
}
