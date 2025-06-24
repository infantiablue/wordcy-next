'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Image from 'next/image'

// Skeleton loading component for smooth initial render
const QuoteSkeleton = () => (
  <div className="break-inside-avoid mb-6 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden animate-pulse">
    {/* Book cover skeleton */}
    <div className="relative h-32 bg-gradient-to-r from-gray-300 to-gray-400 dark:from-gray-600 dark:to-gray-700">
      <div className="absolute bottom-0 left-4">
        <div className="w-20 h-30 bg-gray-400 dark:bg-gray-500 rounded shadow-lg"></div>
      </div>
    </div>
    
    {/* Content skeleton */}
    <div className="p-6">
      <div className="space-y-3">
        <div className="h-4 bg-gray-200 dark:bg-gray-600 rounded w-full"></div>
        <div className="h-4 bg-gray-200 dark:bg-gray-600 rounded w-5/6"></div>
        <div className="h-4 bg-gray-200 dark:bg-gray-600 rounded w-4/6"></div>
      </div>
      
      {/* Footer skeleton */}
      <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-200 dark:border-gray-600">
        <div className="flex items-center space-x-4">
          <div className="h-3 bg-gray-200 dark:bg-gray-600 rounded w-16"></div>
          <div className="h-3 bg-gray-200 dark:bg-gray-600 rounded w-12"></div>
        </div>
        <div className="flex space-x-2">
          <div className="h-6 bg-gray-200 dark:bg-gray-600 rounded w-12"></div>
          <div className="h-6 bg-gray-200 dark:bg-gray-600 rounded w-14"></div>
        </div>
      </div>
    </div>
  </div>
)

// Optimized image component with loading states
const OptimizedBookCover = ({ src, alt, title, author, width = 80, height = 120 }) => {
  const [imageLoaded, setImageLoaded] = useState(false)
  const [imageError, setImageError] = useState(false)
  
  const DefaultBookCover = () => (
    <div 
      className="flex flex-col justify-between p-2 bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 text-white rounded-lg shadow-lg relative overflow-hidden"
      style={{ width, height, minWidth: width, minHeight: height }}
    >
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-1 left-1 w-2 h-2 border border-white rounded-full"></div>
        <div className="absolute top-2 right-1 w-1 h-1 border border-white rotate-45"></div>
        <div className="absolute bottom-3 left-1 w-1.5 h-1.5 border border-white"></div>
        <div className="absolute bottom-1 right-1 w-1 h-1 bg-white rounded-full"></div>
      </div>
      
      <div className="relative z-10">
        <div className="text-[8px] font-medium opacity-75 mb-1">BOOK</div>
        <h3 className="text-[10px] font-bold leading-tight mb-1 line-clamp-2">
          {title || 'Book Title'}
        </h3>
      </div>
      
      <div className="relative z-10">
        <div className="text-[7px] opacity-75 mb-1">by</div>
        <div className="text-[8px] font-medium line-clamp-1">
          {author || 'Author'}
        </div>
      </div>
    </div>
  )

  if (!src || imageError) {
    return <DefaultBookCover />
  }

  const isSupabaseImage = src.includes('supabase')

  return (
    <div className="relative" style={{ width, height }}>
      {!imageLoaded && (
        <div 
          className="absolute inset-0 bg-gray-300 dark:bg-gray-600 rounded animate-pulse"
          style={{ width, height }}
        />
      )}
      
      {isSupabaseImage ? (
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          className={`shadow-lg rounded object-cover transition-opacity duration-300 ${
            imageLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          onLoad={() => setImageLoaded(true)}
          onError={() => setImageError(true)}
          sizes={`${width}px`}
          priority={false}
        />
      ) : (
        <img
          src={src}
          alt={alt}
          className={`shadow-lg rounded object-cover transition-opacity duration-300 ${
            imageLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ width, height }}
          onLoad={() => setImageLoaded(true)}
          onError={() => setImageError(true)}
          loading="lazy"
        />
      )}
    </div>
  )
}

// Main optimized masonry component
export const OptimizedMasonry = ({ 
  quotes, 
  loading, 
  onEdit, 
  onDelete, 
  editingQuote, 
  editFormData, 
  onEditSubmit, 
  onEditCancel,
  onEditFormChange,
  getQuoteFontSizeClass,
  isPublicView = false,
  // Explore page specific props
  onSave = null,
  savingQuoteId = null,
  user = null
}) => {
  const [visibleQuotes, setVisibleQuotes] = useState([])
  const [loadingMore, setLoadingMore] = useState(false)
  const observerRef = useRef()
  const [itemsToShow, setItemsToShow] = useState(6) // Start with fewer items

  // Progressive loading - show items in batches
  useEffect(() => {
    if (quotes.length > 0) {
      const timer = setTimeout(() => {
        setVisibleQuotes(quotes.slice(0, itemsToShow))
      }, 100) // Small delay to prevent flash

      return () => clearTimeout(timer)
    }
  }, [quotes, itemsToShow])

  // Intersection observer for infinite scroll
  const lastQuoteElementRef = useCallback(node => {
    if (loading) return
    if (observerRef.current) observerRef.current.disconnect()
    
    observerRef.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && visibleQuotes.length < quotes.length) {
        setLoadingMore(true)
        setTimeout(() => {
          setItemsToShow(prev => Math.min(prev + 6, quotes.length))
          setLoadingMore(false)
        }, 300) // Simulate loading delay
      }
    })
    
    if (node) observerRef.current.observe(node)
  }, [loading, visibleQuotes.length, quotes.length])

  // Skeleton loading state
  if (loading) {
    return (
      <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <QuoteSkeleton key={`skeleton-${index}`} />
        ))}
      </div>
    )
  }

  if (quotes.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-500 dark:text-gray-400">
          <svg
            className="mx-auto h-12 w-12 text-gray-400 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z"
            />
          </svg>
          <p className="text-lg font-medium mb-2">No quotes found</p>
          <p className="text-sm">Start collecting your favorite quotes!</p>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Optimized CSS Masonry Grid with proper container queries */}
      <div 
        className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6"
        style={{
          columnFill: 'balance',
          orphans: 1,
          widows: 1
        }}
      >
        {visibleQuotes.map((quote, index) => {
          const isLast = index === visibleQuotes.length - 1
          const bookData = quote.books || {
            title: quote.book_title,
            author: quote.author,
            thumbnail_url: quote.book_cover_url
          }

          return (
            <div
              key={quote.id}
              ref={isLast ? lastQuoteElementRef : null}
              className="break-inside-avoid mb-6 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-all duration-300 hover:scale-[1.02]"
              style={{ 
                pageBreakInside: 'avoid',
                breakInside: 'avoid'
              }}
            >
              {/* Book Cover Header - Fixed height to prevent layout shift */}
              <div className="relative h-32 bg-gradient-to-r from-blue-500 to-purple-600">
                <div className="absolute bottom-0 left-4">
                  <OptimizedBookCover
                    src={bookData.thumbnail_url || bookData.cover_url}
                    alt={bookData.title}
                    title={bookData.title}
                    author={bookData.author}
                    width={80}
                    height={120}
                  />
                </div>
              </div>

              {/* Quote Content */}
              <div className="p-6">
                {editingQuote === quote.id ? (
                  // Edit mode
                  <div className="space-y-4">
                    <textarea
                      value={editFormData.content}
                      onChange={(e) => onEditFormChange({ ...editFormData, content: e.target.value })}
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                    
                    <div className="flex space-x-4">
                      <input
                        type="number"
                        placeholder="Page number"
                        value={editFormData.pageNumber}
                        onChange={(e) => onEditFormChange({ ...editFormData, pageNumber: e.target.value })}
                        className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                      
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={editFormData.isPublic}
                          onChange={(e) => onEditFormChange({ ...editFormData, isPublic: e.target.checked })}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">Public</span>
                      </label>
                    </div>

                    <div className="flex space-x-2">
                      <button
                        onClick={() => onEditSubmit(quote.id)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                      >
                        Save
                      </button>
                      <button
                        onClick={onEditCancel}
                        className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  // Display mode
                  <>
                    <blockquote className={`${getQuoteFontSizeClass()} text-gray-900 dark:text-white mb-4 leading-relaxed italic`}>
                      &ldquo;{quote.content}&rdquo;
                    </blockquote>
                    
                    <div className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                      <div className="font-medium">{bookData.title}</div>
                      <div>by {bookData.author}</div>
                    </div>
                    
                    <div className="flex items-center justify-between border-t border-gray-200 dark:border-gray-600 pt-4">
                      <div className="flex items-center space-x-4">
                        {quote.page_number && (
                          <span className="text-sm text-gray-600 dark:text-gray-400">
                            Page {quote.page_number}
                          </span>
                        )}
                        
                        <div className="flex items-center space-x-1">
                          {quote.is_public ? (
                            <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/>
                              <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/>
                            </svg>
                          ) : (
                            <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clipRule="evenodd"/>
                              <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.065 7 9.542 7 .847 0 1.669-.105 2.454-.303z"/>
                            </svg>
                          )}
                          <span className="text-xs text-gray-500">
                            {quote.is_public ? 'Public' : 'Private'}
                          </span>
                        </div>
                      </div>

                      {!isPublicView ? (
                        // Personal quotes - Edit/Delete buttons
                        <div className="flex space-x-2">
                          <button
                            onClick={() => onEdit(quote)}
                            className="px-3 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-md hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors text-sm"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => onDelete(quote.id)}
                            className="px-3 py-1 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-md hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors text-sm"
                          >
                            Delete
                          </button>
                        </div>
                      ) : onSave && (
                        // Explore quotes - Save to Collection button
                        <div className="mt-4">
                          {user ? (
                            <button
                              onClick={() => onSave(quote)}
                              disabled={savingQuoteId === quote.id}
                              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium flex items-center justify-center space-x-2"
                            >
                              {savingQuoteId === quote.id ? (
                                <>
                                  <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                                  <span>Saving...</span>
                                </>
                              ) : (
                                <>
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                  </svg>
                                  <span>Save to Collection</span>
                                </>
                              )}
                            </button>
                          ) : (
                            <a
                              href="/auth/login"
                              className="w-full px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors text-sm font-medium text-center block"
                            >
                              Sign in to Save
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Loading more indicator */}
      {loadingMore && (
        <div className="flex justify-center items-center py-8">
          <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-blue-500"></div>
          <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">Loading more quotes...</span>
        </div>
      )}
    </>
  )
}

export { OptimizedBookCover }
export default OptimizedMasonry