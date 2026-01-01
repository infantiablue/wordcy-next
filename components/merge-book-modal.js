'use client'

import { useState } from 'react'
import Image from 'next/image'

const getBookCover = (book) => book.thumbnail_url || book.cover_url

function BookCard({ book, label, isRecommended, coverSelectable, coverSelected, onCoverSelect }) {
  return (
    <div className="flex-1">
      <div className="text-center mb-3">
        <span className={`text-sm font-medium ${
          label === 'From'
            ? 'text-orange-600 dark:text-orange-400'
            : 'text-green-600 dark:text-green-400'
        }`}>
          {label}
        </span>
        {isRecommended && (
          <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
            Recommended
          </span>
        )}
      </div>

      <div className={`bg-gray-50 dark:bg-gray-700 rounded-lg p-4 ${
        coverSelectable ? 'cursor-pointer hover:ring-2 hover:ring-blue-400' : ''
      } ${coverSelected ? 'ring-2 ring-blue-500' : ''}`}
        onClick={coverSelectable ? onCoverSelect : undefined}
      >
        {/* Cover */}
        <div className="aspect-[2/3] bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-600 dark:to-gray-700 relative overflow-hidden rounded-md mb-3 mx-auto max-w-[120px]">
          {getBookCover(book) ? (
            <Image
              src={getBookCover(book)}
              alt={book.title}
              fill
              className="object-cover"
              sizes="120px"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <svg className="w-8 h-8 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          )}

          {coverSelectable && (
            <div className="absolute top-1 right-1">
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                coverSelected
                  ? 'bg-blue-500 border-blue-500'
                  : 'bg-white border-gray-300'
              }`}>
                {coverSelected && (
                  <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Book Info */}
        <div className="text-center">
          <h4 className="font-medium text-gray-900 dark:text-white text-sm line-clamp-2 mb-1">
            {book.title}
          </h4>
          <p className="text-gray-600 dark:text-gray-400 text-xs mb-2">
            {book.author}
          </p>
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
            {book.quoteCount} {book.quoteCount === 1 ? 'quote' : 'quotes'}
          </span>
        </div>
      </div>
    </div>
  )
}

/**
 * Modal for merging duplicate books
 * @param {Object} props
 * @param {Object} props.sourceBook - Book to merge from { id, title, author, cover_url, thumbnail_url, quoteCount }
 * @param {Object} props.targetBook - Book to merge into { id, title, author, cover_url, thumbnail_url, quoteCount }
 * @param {string} props.recommendedId - ID of the recommended target book
 * @param {Function} props.onMerge - Callback when merge is confirmed (sourceBookId, targetBookId, keepSourceCover)
 * @param {Function} props.onClose - Callback to close the modal
 * @param {boolean} props.loading - Whether merge is in progress
 */
export default function MergeBookModal({
  sourceBook,
  targetBook,
  recommendedId,
  onMerge,
  onClose,
  loading = false
}) {
  // Allow user to swap source/target
  const [source, setSource] = useState(sourceBook)
  const [target, setTarget] = useState(targetBook)
  const [selectedCover, setSelectedCover] = useState('target') // 'source' or 'target'

  const handleSwap = () => {
    const temp = source
    setSource(target)
    setTarget(temp)
    // Reset cover selection to new target
    setSelectedCover('target')
  }

  const handleMerge = () => {
    onMerge(source.id, target.id, selectedCover === 'source')
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Merge Books
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
            Move all quotes from one book to another. Select which cover to keep.
          </p>

          {/* Books Side by Side */}
          <div className="flex gap-4 mb-6">
            <BookCard
              book={source}
              label="From"
              isRecommended={false}
              coverSelectable={true}
              coverSelected={selectedCover === 'source'}
              onCoverSelect={() => setSelectedCover('source')}
            />

            {/* Swap Button */}
            <div className="flex items-center">
              <button
                onClick={handleSwap}
                disabled={loading}
                className="p-2 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
                title="Swap direction"
              >
                <svg className="w-5 h-5 text-gray-600 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
              </button>
            </div>

            <BookCard
              book={target}
              label="Into"
              isRecommended={target.id === recommendedId}
              coverSelectable={true}
              coverSelected={selectedCover === 'target'}
              onCoverSelect={() => setSelectedCover('target')}
            />
          </div>

          {/* Summary */}
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 mb-6">
            <p className="text-sm text-gray-700 dark:text-gray-300">
              <strong>{source.quoteCount}</strong> {source.quoteCount === 1 ? 'quote' : 'quotes'} will be moved from{' '}
              <strong className="text-orange-600 dark:text-orange-400">&ldquo;{source.title}&rdquo;</strong>{' '}
              to{' '}
              <strong className="text-green-600 dark:text-green-400">&ldquo;{target.title}&rdquo;</strong>.
            </p>
            {selectedCover === 'source' && (
              <p className="text-sm text-blue-600 dark:text-blue-400 mt-2">
                The cover from &ldquo;{source.title}&rdquo; will be used.
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3">
            <button
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleMerge}
              disabled={loading || source.quoteCount === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center"
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Merging...
                </>
              ) : (
                'Merge Books'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
