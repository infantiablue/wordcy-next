'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'

export function HeroQuotePreview({ quotes }) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    if (quotes.length <= 1) return

    let timeoutId = null
    const interval = setInterval(() => {
      // Fade out
      setIsVisible(false)

      // After fade out, change quote and fade in
      timeoutId = setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % quotes.length)
        setIsVisible(true)
      }, 300)
    }, 5000)

    return () => {
      clearInterval(interval)
      if (timeoutId) clearTimeout(timeoutId)
    }
  }, [quotes.length])

  if (!quotes || quotes.length === 0) return null

  const currentQuote = quotes[currentIndex]

  return (
    <div className="relative">
      <div
        className={`bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden transition-opacity duration-300 ${
          isVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* Gradient header with book cover */}
        <div className="relative h-24 bg-gradient-to-r from-amber-200 to-orange-100 dark:from-gray-700 dark:to-gray-600">
          {currentQuote.book_cover_url && (
            <div className="absolute bottom-0 left-4 w-[60px] h-[90px]">
              <Image
                src={currentQuote.book_cover_url}
                alt={currentQuote.book_title}
                width={60}
                height={90}
                priority={true}
                className="w-full h-full object-cover rounded shadow-lg"
                unoptimized={currentQuote.book_cover_url?.includes('googleusercontent') || currentQuote.book_cover_url?.includes('books.google')}
              />
            </div>
          )}
        </div>

        {/* Quote content */}
        <div className="p-5 pt-8">
          <blockquote className="text-base italic text-gray-900 dark:text-white mb-4 leading-relaxed line-clamp-3">
            &ldquo;{currentQuote.content}&rdquo;
          </blockquote>

          {/* Attribution + Navigation dots */}
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600 dark:text-gray-400">
              <div className="font-medium">{currentQuote.author}</div>
              <div>{currentQuote.book_title}</div>
            </div>

            {/* Quote indicator dots */}
            {quotes.length > 1 && (
              <div className="flex gap-1.5">
                {quotes.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      setIsVisible(false)
                      setTimeout(() => {
                        setCurrentIndex(index)
                        setIsVisible(true)
                      }, 300)
                    }}
                    className={`w-2 h-2 rounded-full transition-all ${
                      index === currentIndex
                        ? 'bg-amber-500 w-4'
                        : 'bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500'
                    }`}
                    aria-label={`Go to quote ${index + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
