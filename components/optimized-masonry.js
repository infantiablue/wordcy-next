'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import DefaultBookCover from '@/components/default-book-cover'
import { getTopicDisplayName } from '@/lib/constants/topics'
import { slugifyAuthor } from '@/lib/queries/authors'
import { slugifyBook } from '@/lib/queries/books'
import ShareButton from '@/components/share-button'
import { LikeButton } from '@/components/like-button'
import { SaveButton } from '@/components/save-button'
import { PinButton } from '@/components/pin-button'
import { QuoteSkeleton } from '@/components/skeletons/quote-skeleton'
import { getWordCount, isSupabaseImage } from '@/lib/utils'

// Optimized image component with loading states
// displayWidth/displayHeight control visual size, fetchWidth/fetchHeight control image resolution
const OptimizedBookCover = ({
  src,
  alt,
  title,
  author,
  width = 80,
  height = 120,
  // Fetch at 2x resolution for sharper display on retina screens
  fetchWidth,
  fetchHeight
}) => {
  const [imageLoaded, setImageLoaded] = useState(false)
  const [imageError, setImageError] = useState(false)

  // Use 2x resolution for fetching if not specified (for sharper images)
  const imgFetchWidth = fetchWidth || width * 2
  const imgFetchHeight = fetchHeight || height * 2

  if (!src || imageError) {
    return <DefaultBookCover title={title} author={author} width={width} height={height} />
  }

  return (
    <div className="relative" style={{ width, height }}>
      {!imageLoaded && (
        <div
          className="absolute inset-0 bg-gray-300 dark:bg-gray-600 rounded animate-pulse"
          style={{ width, height }}
        />
      )}

      <Image
        src={src}
        alt={alt}
        width={imgFetchWidth}
        height={imgFetchHeight}
        className={`shadow-lg rounded object-cover transition-opacity duration-300 ${
          imageLoaded ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ width, height }}
        onLoad={() => setImageLoaded(true)}
        onError={() => setImageError(true)}
        sizes={`${width}px`}
        priority={false}
        // Supabase images can be optimized, but Google Books images need unoptimized flag
        unoptimized={!isSupabaseImage(src) && (src?.includes('books.google') || src?.includes('googleusercontent'))}
      />
    </div>
  )
}

// Empty set constant to avoid creating new Set on each render
const EMPTY_SET = new Set()

// Main optimized masonry component
export const OptimizedMasonry = ({
  quotes = [],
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
  // Liked quotes tracking
  userLikedQuoteIds = EMPTY_SET,
  // Callback when user unsaves a quote (for removal from list)
  onUnsave = null,
  // Layout options for different page contexts
  showBookHeader = true,
  showBookInfo = true,
  // Enable author/book links for SEO pages (topic pages)
  enableAuthorBookLinks = false,
  // Disable progressive loading for pages with pre-fetched data
  disableProgressiveLoading = false,
  // Pinned quotes support (personal collection only)
  pinnedQuotes,
  onPinnedChange
}) => {
  // State for progressive loading (only used when enabled)
  const [progressiveQuotes, setProgressiveQuotes] = useState([])
  const [loadingMore, setLoadingMore] = useState(false)
  const observerRef = useRef()
  const [itemsToShow, setItemsToShow] = useState(6) // Start with fewer items

  // Progressive loading - show items in batches (only when enabled)
  useEffect(() => {
    if (disableProgressiveLoading) return

    // Progressive loading with delay for infinite scroll pages
    if (quotes.length > 0) {
      const timer = setTimeout(() => {
        setProgressiveQuotes(quotes.slice(0, itemsToShow))
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [quotes, itemsToShow, disableProgressiveLoading])

  // Determine which quotes to display
  const visibleQuotes = disableProgressiveLoading ? quotes : progressiveQuotes

  // Cleanup IntersectionObserver on unmount
  useEffect(() => {
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect()
      }
    }
  }, [])

  // Intersection observer for infinite scroll (skip when progressive loading is disabled)
  const lastQuoteElementRef = useCallback(node => {
    if (loading || disableProgressiveLoading) return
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
  }, [loading, disableProgressiveLoading, visibleQuotes.length, quotes.length])

  // Skeleton loading state
  if (loading) {
    return (
      <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <QuoteSkeleton key={`skeleton-${index}`} variant="masonry" />
        ))}
      </div>
    )
  }

  if (quotes.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-700 dark:text-gray-300">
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
              className="break-inside-avoid mb-6 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-lg transition-all duration-300 hover:scale-[1.02]"
              style={{ 
                pageBreakInside: 'avoid',
                breakInside: 'avoid'
              }}
            >
              {/* Book Cover Header - Fixed height to prevent layout shift */}
              {showBookHeader && (
                <div className="relative h-32 bg-gradient-to-r from-amber-200 to-orange-100 dark:from-gray-700 dark:to-gray-600 rounded-t-lg overflow-hidden">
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
              )}

              {/* Quote Content */}
              <div className="p-6">
                {editingQuote === quote.id ? (
                  // Edit mode
                  <div className="space-y-4">
                    <textarea
                      value={editFormData.content}
                      onChange={(e) => onEditFormChange({ ...editFormData, content: e.target.value })}
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                    />
                    
                    <div className="flex space-x-4">
                      <input
                        type="number"
                        placeholder="Page number"
                        value={editFormData.pageNumber}
                        onChange={(e) => onEditFormChange({ ...editFormData, pageNumber: e.target.value })}
                        className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                      />
                      
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={editFormData.isPublic}
                          onChange={(e) => onEditFormChange({ ...editFormData, isPublic: e.target.checked })}
                          className="h-4 w-4 text-amber-700 focus:ring-amber-500 border-gray-300 rounded"
                        />
                        <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">Public</span>
                      </label>
                    </div>

                    <div className="flex space-x-2">
                      <button
                        onClick={() => onEditSubmit(quote.id)}
                        className="px-4 py-2 bg-amber-700 text-white rounded-md hover:bg-amber-800 transition-colors"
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
                      <Link
                        href={`/q/${quote.id}`}
                        className="hover:text-amber-800 dark:hover:text-amber-200 transition-colors"
                      >
                        &ldquo;{quote.content}&rdquo;
                      </Link>
                    </blockquote>

                    {showBookInfo && (
                      <div className="text-sm text-gray-700 dark:text-gray-300 mb-4">
                        {enableAuthorBookLinks && bookData.title && bookData.author ? (
                          <>
                            <Link
                              href={`/book/${slugifyBook(bookData.title, bookData.author)}`}
                              className="font-medium hover:text-amber-700 dark:hover:text-amber-300 hover:underline"
                            >
                              {bookData.title}
                            </Link>
                            <div>
                              by{' '}
                              <Link
                                href={`/author/${slugifyAuthor(bookData.author)}`}
                                className="hover:text-amber-700 dark:hover:text-amber-300 hover:underline"
                              >
                                {bookData.author}
                              </Link>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="font-medium">{bookData.title}</div>
                            <div>by {bookData.author}</div>
                          </>
                        )}
                      </div>
                    )}

                    {/* Topic pills for SEO interlinking */}
                    {quote.topics?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {quote.topics.slice(0, 3).map(topic => (
                          <Link
                            key={topic}
                            href={`/topics/${topic}`}
                            className="text-xs px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-900/50 transition-colors"
                          >
                            {getTopicDisplayName(topic)}
                          </Link>
                        ))}
                      </div>
                    )}

                    {/* Metadata Footer */}
                    <div className="border-t border-gray-100 dark:border-gray-700 pt-3 mt-4">
                      {/* Engagement Metrics + Actions + Contextual Info */}
                      <div className="flex items-center justify-between">
                        {/* Left: Like + Save + Share + Edit/Delete */}
                        <div className="flex items-center gap-3">
                          <LikeButton
                            quoteId={quote.id}
                            initialCount={quote.like_count || 0}
                            initialLiked={userLikedQuoteIds.has(quote.id)}
                            size="sm"
                          />
                          {/* Save button - unified icon + count */}
                          <SaveButton
                            quoteId={quote.id}
                            initialCount={quote.save_count || 0}
                            size="sm"
                            onUnsave={onUnsave}
                          />
                          {/* Share button */}
                          <ShareButton
                            quote={quote}
                            book={bookData}
                            quoteId={isPublicView ? quote.id : (quote.is_public ? quote.id : null)}
                            size="sm"
                          />
                          {/* Pin button - personal collection only */}
                          {!isPublicView && pinnedQuotes !== undefined && (
                            <PinButton
                              quoteId={quote.id}
                              pinnedQuotes={pinnedQuotes}
                              onPinnedChange={onPinnedChange}
                            />
                          )}
                          {/* Edit/Delete buttons - only for user-created quotes (not crawled) */}
                          {!isPublicView && quote.canEdit && onEdit && onDelete && (
                            <>
                              <button
                                onClick={() => onEdit(quote)}
                                className="p-1.5 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-amber-100 dark:hover:bg-amber-900/30 group transition-colors cursor-pointer"
                                title="Edit quote"
                              >
                                <svg className="w-4 h-4 text-gray-700 dark:text-gray-300 group-hover:text-amber-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>
                              <button
                                onClick={() => onDelete(quote.id)}
                                className="p-1.5 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-red-100 dark:hover:bg-red-900/30 group transition-colors cursor-pointer"
                                title="Delete quote"
                              >
                                <svg className="w-4 h-4 text-gray-700 dark:text-gray-300 group-hover:text-red-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            </>
                          )}
                        </div>
                        {/* Right: Word count, page, visibility */}
                        <div className="flex items-center gap-2 text-xs text-gray-400 dark:text-gray-500">
                          <span>{getWordCount(quote.content)}w</span>
                          {quote.page_number && (
                            <>
                              <span className="text-gray-300 dark:text-gray-600">•</span>
                              <span>p.{quote.page_number}</span>
                            </>
                          )}
                          {!isPublicView && (
                            <span className={`ml-1 ${quote.is_public ? 'text-green-500' : 'text-gray-400'}`} title={quote.is_public ? 'Public' : 'Private'}>
                              {quote.is_public ? (
                                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                  <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/>
                                  <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/>
                                </svg>
                              ) : (
                                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clipRule="evenodd"/>
                                  <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.065 7 9.542 7 .847 0 1.669-.105 2.454-.303z"/>
                                </svg>
                              )}
                            </span>
                          )}
                        </div>
                      </div>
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
          <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-amber-500"></div>
          <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">Loading more quotes...</span>
        </div>
      )}
    </>
  )
}

export { OptimizedBookCover }
export default OptimizedMasonry