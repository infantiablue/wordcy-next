'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import { getBookCoverUrl } from '@/lib/utils'

/**
 * Modal for displaying similar books when creating a new book
 * Allows user to choose an existing book or create a new one
 */
export function SimilarBookModal({
  isOpen,
  similarBooks,
  newBookData,
  onSelectBook,
  onCreateNew,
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

  // Focus modal when opened
  useEffect(() => {
    if (isOpen && modalRef.current) {
      modalRef.current.focus()
    }
  }, [isOpen])

  if (!isOpen || !similarBooks || similarBooks.length === 0) return null

  // Find the recommended book (library book or highest similarity)
  const recommendedBook = similarBooks.find(b => b.isLibraryBook) || similarBooks[0]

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
        className="relative w-full max-w-lg max-h-[85vh] bg-white dark:bg-gray-900 rounded-xl shadow-2xl overflow-hidden flex flex-col"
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
                <svg className="w-5 h-5 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
                </svg>
                Similar Book Found
              </h2>
              <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">
                This book may already exist in the library. Would you like to use the existing one?
              </p>
            </div>
            <button
              onClick={onClose}
              disabled={isSaving}
              className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 disabled:opacity-50 cursor-pointer"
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
          {/* Your book info */}
          <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <p className="text-xs text-gray-700 dark:text-gray-300 uppercase tracking-wide mb-1">You entered:</p>
            <p className="font-medium text-gray-900 dark:text-white">{newBookData.title}</p>
            <p className="text-sm text-gray-700 dark:text-gray-300">{newBookData.author}</p>
          </div>

          {/* Similar books */}
          <div className="space-y-3">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {similarBooks.length === 1 ? 'Existing book:' : 'Similar existing books:'}
            </p>

            {similarBooks.map((item, index) => {
              const book = item.book
              const isRecommended = book.id === recommendedBook.book.id
              const coverUrl = getBookCoverUrl(book)

              return (
                <div
                  key={book.id}
                  className={`relative flex items-start gap-3 p-3 rounded-lg border-2 transition-all cursor-pointer ${
                    isRecommended
                      ? 'border-amber-400 dark:border-amber-500 bg-amber-50 dark:bg-amber-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                  onClick={() => !isSaving && onSelectBook(book)}
                >
                  {/* Recommended badge */}
                  {isRecommended && (
                    <span className="absolute -top-2 -right-2 px-2 py-0.5 text-xs font-medium bg-amber-400 text-amber-900 rounded-full">
                      Recommended
                    </span>
                  )}

                  {/* Book cover */}
                  <div className="flex-shrink-0 w-12 h-16 bg-gray-100 dark:bg-gray-800 rounded overflow-hidden">
                    {coverUrl ? (
                      <Image
                        src={coverUrl}
                        alt={book.title}
                        width={48}
                        height={64}
                        className="w-full h-full object-cover"
                        style={{ height: "auto" }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
                        </svg>
                      </div>
                    )}
                  </div>

                  {/* Book info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 dark:text-white truncate">{book.title}</p>
                    <p className="text-sm text-gray-700 dark:text-gray-300 truncate">{book.author}</p>
                    <div className="mt-1 flex items-center gap-2">
                      {item.isLibraryBook && (
                        <span className="inline-flex items-center px-1.5 py-0.5 text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded">
                          Library
                        </span>
                      )}
                      {item.isEditionMatch && (
                        <span className="inline-flex items-center px-1.5 py-0.5 text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded">
                          Different edition
                        </span>
                      )}
                      <span className="text-xs text-gray-500 dark:text-gray-500">
                        {Math.round(item.similarity * 100)}% match
                      </span>
                    </div>
                  </div>

                  {/* Select button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelectBook(book)
                    }}
                    disabled={isSaving}
                    className="flex-shrink-0 px-3 py-1.5 text-sm bg-amber-700 hover:bg-amber-800 text-white rounded-lg disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    Use this
                  </button>
                </div>
              )
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-700 dark:text-gray-300">
              Using an existing book keeps your library organized.
            </p>
            <button
              onClick={onCreateNew}
              disabled={isSaving}
              className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-200 disabled:opacity-50 cursor-pointer"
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
                'Create new book anyway'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SimilarBookModal
