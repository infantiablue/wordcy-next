'use client'

import Image from 'next/image'
import {
  formatSimilarity,
  getMatchTypeLabel,
  getMatchTypeColor
} from '@/lib/quote-similarity'

/**
 * Compact card displaying a similar quote with save action
 */
export function SimilarQuoteCard({
  quote,
  onSave,
  showSaveButton = true,
  maxContentLength = 150
}) {
  const truncatedContent = quote.content.length > maxContentLength
    ? quote.content.substring(0, maxContentLength) + '...'
    : quote.content

  return (
    <div className="p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 transition-colors">
      <div className="flex items-start gap-3">
        {/* Book cover thumbnail */}
        <div className="flex-shrink-0">
          {quote.book.coverUrl ? (
            <Image
              src={quote.book.coverUrl}
              alt={quote.book.title}
              width={40}
              height={60}
              className="rounded shadow-sm object-cover"
              style={{ height: "auto" }}
              onError={(e) => {
                e.target.style.display = 'none'
              }}
            />
          ) : (
            <div className="w-[40px] h-[60px] bg-gradient-to-br from-amber-200 to-orange-100 rounded shadow-sm flex items-center justify-center">
              <svg className="w-4 h-4 text-amber-700/70" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
              </svg>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className="text-sm text-gray-700 dark:text-gray-300 italic line-clamp-3 leading-relaxed">
            &ldquo;{truncatedContent}&rdquo;
          </p>

          {/* Book info */}
          <div className="mt-2 flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-gray-700 dark:text-gray-300">
            <span className="font-medium text-gray-700 dark:text-gray-300 truncate max-w-[150px]">
              {quote.book.title}
            </span>
            <span>by {quote.book.author}</span>
          </div>

          {/* Badges */}
          <div className="mt-2 flex items-center flex-wrap gap-2">
            {/* Match type badge */}
            <span className={`text-xs px-2 py-0.5 rounded-full ${getMatchTypeColor(quote.matchType)}`}>
              {getMatchTypeLabel(quote.matchType)}
            </span>

            {/* Similarity score */}
            <span className="text-xs text-gray-400 dark:text-gray-500">
              {formatSimilarity(quote.similarity)} match
            </span>

            {/* Source badge */}
            {quote.source === 'crawled' && (
              <span className="text-xs text-amber-700 dark:text-amber-300">
                from Explore
              </span>
            )}

            {/* Save count */}
            {quote.saveCount > 0 && (
              <span className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
                </svg>
                {quote.saveCount}
              </span>
            )}

            {/* Own quote indicator */}
            {quote.isOwnQuote && (
              <span className="text-xs text-amber-700 dark:text-amber-300">
                Your quote
              </span>
            )}
          </div>
        </div>

        {/* Save button */}
        {showSaveButton && !quote.isOwnQuote && (
          <button
            onClick={() => onSave(quote.id)}
            className="flex-shrink-0 px-3 py-1.5 text-sm bg-amber-600 text-white rounded-md hover:bg-amber-800 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800"
          >
            Save this
          </button>
        )}
      </div>
    </div>
  )
}

export default SimilarQuoteCard
