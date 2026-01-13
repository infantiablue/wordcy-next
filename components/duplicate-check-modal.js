'use client'

import { useEffect, useRef } from 'react'
import { SimilarQuoteCard } from './similar-quote-card'
import { MATCH_TYPES } from '@/lib/quote-similarity'

/**
 * Modal dialog for displaying similar quotes and offering save options
 */
export function DuplicateCheckModal({
  isOpen,
  results,
  onSaveExisting,
  onAddAnyway,
  onClose,
  isSaving = false
}) {
  const modalRef = useRef(null)

  // Handle escape key to close modal
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen && !isSaving) {
        onClose()
      }
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isOpen, isSaving, onClose])

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  // Focus trap - focus modal when opened
  useEffect(() => {
    if (isOpen && modalRef.current) {
      modalRef.current.focus()
    }
  }, [isOpen])

  if (!isOpen || !results) return null

  const { exactMatch, similarQuotes, suggestions } = results

  // Group quotes by match type for better organization
  const groupedQuotes = {
    sameBook: similarQuotes.filter(q => q.matchType === MATCH_TYPES.SAME_BOOK),
    sameEdition: similarQuotes.filter(q => q.matchType === MATCH_TYPES.SAME_EDITION),
    sameAuthor: similarQuotes.filter(q => q.matchType === MATCH_TYPES.SAME_AUTHOR),
    other: similarQuotes.filter(q => q.matchType === MATCH_TYPES.OTHER)
  }

  const hasHighPriorityMatches = groupedQuotes.sameBook.length > 0 || groupedQuotes.sameEdition.length > 0

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) {
          onClose()
        }
      }}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="relative w-full max-w-2xl max-h-[85vh] bg-white dark:bg-gray-900 rounded-xl shadow-2xl overflow-hidden flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        {/* Header */}
        <div className="flex-shrink-0 px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-start justify-between">
            <div>
              <h2
                id="modal-title"
                className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2"
              >
                {exactMatch ? (
                  <>
                    <svg className="w-5 h-5 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    Duplicate Quote Detected
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                    Similar Quotes Found
                  </>
                )}
              </h2>
              <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">
                {exactMatch
                  ? 'You already have this exact quote saved.'
                  : `We found ${similarQuotes.length} similar quote${similarQuotes.length !== 1 ? 's' : ''}. Would you like to save one of these instead?`
                }
              </p>
            </div>
            <button
              onClick={onClose}
              disabled={isSaving}
              className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 disabled:opacity-50"
              aria-label="Close"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {/* Exact match warning */}
          {exactMatch && (
            <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
              <p className="text-sm text-yellow-800 dark:text-yellow-200 italic">
                &ldquo;{exactMatch.content.length > 200 ? exactMatch.content.substring(0, 200) + '...' : exactMatch.content}&rdquo;
              </p>
              <p className="mt-2 text-xs text-yellow-600 dark:text-yellow-400">
                From: {exactMatch.book.title} by {exactMatch.book.author}
              </p>
            </div>
          )}

          {/* Similar quotes grouped by priority */}
          {!exactMatch && (
            <div className="space-y-4">
              {/* Same book matches */}
              {groupedQuotes.sameBook.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    From this book
                  </h3>
                  <div className="space-y-2">
                    {groupedQuotes.sameBook.map(quote => (
                      <SimilarQuoteCard
                        key={quote.id}
                        quote={quote}
                        onSave={onSaveExisting}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Same edition matches */}
              {groupedQuotes.sameEdition.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    From different editions of this book
                  </h3>
                  <div className="space-y-2">
                    {groupedQuotes.sameEdition.map(quote => (
                      <SimilarQuoteCard
                        key={quote.id}
                        quote={quote}
                        onSave={onSaveExisting}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Same author matches */}
              {groupedQuotes.sameAuthor.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    From other books by this author
                  </h3>
                  <div className="space-y-2">
                    {groupedQuotes.sameAuthor.map(quote => (
                      <SimilarQuoteCard
                        key={quote.id}
                        quote={quote}
                        onSave={onSaveExisting}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Other similar quotes - only show if no high-priority matches */}
              {groupedQuotes.other.length > 0 && !hasHighPriorityMatches && (
                <div>
                  <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Similar quotes from other books
                  </h3>
                  <div className="space-y-2">
                    {groupedQuotes.other.slice(0, 3).map(quote => (
                      <SimilarQuoteCard
                        key={quote.id}
                        quote={quote}
                        onSave={onSaveExisting}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
          <div className="flex items-center justify-end gap-3">
            <button
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-200 disabled:opacity-50"
            >
              Cancel
            </button>
            {!exactMatch && (
              <button
                onClick={onAddAnyway}
                disabled={isSaving}
                className="px-4 py-2 text-sm bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 transition-colors"
              >
                {isSaving ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Saving...
                  </span>
                ) : (
                  'Add my version anyway'
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default DuplicateCheckModal
