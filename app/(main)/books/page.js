'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useToast } from '@/hooks/useToast'
import { getBookCoverUrl, devError } from '@/lib/utils'
import Link from 'next/link'
import Image from 'next/image'
import MergeBookModal from '@/components/merge-book-modal'

export default function BooksPage() {
  const { user, supabase } = useAuth()
  const { showSuccess, showError } = useToast()
  const [books, setBooksWithQuotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filteredBooks, setFilteredBooks] = useState([])

  // Duplicate detection state
  const [duplicateGroups, setDuplicateGroups] = useState([])
  const [dismissedDuplicates, setDismissedDuplicates] = useState([])
  const [showMergeModal, setShowMergeModal] = useState(false)
  const [mergeBooks, setMergeBooks] = useState({ source: null, target: null, recommended: null })
  const [merging, setMerging] = useState(false)

  // Load dismissed duplicates from localStorage
  useEffect(() => {
    const dismissed = localStorage.getItem('dismissedDuplicates')
    if (dismissed) {
      try {
        setDismissedDuplicates(JSON.parse(dismissed))
      } catch {
        // Invalid JSON, reset
        localStorage.removeItem('dismissedDuplicates')
      }
    }
  }, [])

  useEffect(() => {
    if (user && supabase) {
      fetchBooksWithQuotes()
      fetchDuplicates()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, supabase])

  useEffect(() => {
    if (searchQuery) {
      const filtered = books.filter(book => 
        book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        book.author.toLowerCase().includes(searchQuery.toLowerCase())
      )
      setFilteredBooks(filtered)
    } else {
      setFilteredBooks(books)
    }
  }, [searchQuery, books])

  const fetchBooksWithQuotes = async () => {
    try {
      // Query user_saves to get all books from saved quotes
      // This includes both user-created quotes and saved crawled quotes
      const { data: saves, error } = await supabase
        .from('user_saves')
        .select(`
          quote_id,
          created_at,
          quotes (
            id,
            book_id,
            books (
              id,
              title,
              author,
              cover_url,
              thumbnail_url,
              google_books_id
            )
          )
        `)
        .eq('user_id', user.id)

      if (error) {
        devError('Error fetching books:', error)
        return
      }

      // Aggregate quotes by book and track latest update time
      const bookMap = new Map()
      saves.forEach(save => {
        const book = save.quotes?.books
        if (!book) return

        const saveTime = save.created_at

        if (bookMap.has(book.id)) {
          const existing = bookMap.get(book.id)
          existing.quoteCount++
          if (saveTime > existing.lastUpdated) {
            existing.lastUpdated = saveTime
          }
        } else {
          bookMap.set(book.id, {
            ...book,
            quoteCount: 1,
            lastUpdated: saveTime
          })
        }
      })

      // Convert to array and sort by most recently updated, then by title
      const booksWithQuoteCounts = Array.from(bookMap.values())
      booksWithQuoteCounts.sort((a, b) => {
        const timeCompare = b.lastUpdated.localeCompare(a.lastUpdated)
        if (timeCompare !== 0) return timeCompare
        return a.title.localeCompare(b.title)
      })

      setBooksWithQuotes(booksWithQuoteCounts)
    } catch (error) {
      devError('Error fetching books:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchDuplicates = async () => {
    try {
      const response = await fetch('/api/books/duplicates')
      if (!response.ok) return

      const data = await response.json()
      setDuplicateGroups(data.groups || [])
    } catch (error) {
      devError('Error fetching duplicates:', error)
    }
  }

  // Create a key for a duplicate group for dismissal tracking
  const getDuplicateKey = (group) => {
    const ids = group.books.map(b => b.id).sort()
    return ids.join('|')
  }

  // Filter out dismissed duplicates
  const activeDuplicates = duplicateGroups.filter(
    group => !dismissedDuplicates.includes(getDuplicateKey(group))
  )

  const dismissDuplicate = (group) => {
    const key = getDuplicateKey(group)
    const newDismissed = [...dismissedDuplicates, key]
    setDismissedDuplicates(newDismissed)
    localStorage.setItem('dismissedDuplicates', JSON.stringify(newDismissed))
  }

  const openMergeModal = (group) => {
    const books = group.books
    // Sort so recommended (most quotes) is the target
    const sorted = [...books].sort((a, b) => (b.quoteCount || 0) - (a.quoteCount || 0))
    setMergeBooks({
      source: sorted[1] || sorted[0],
      target: sorted[0],
      recommended: group.recommended
    })
    setShowMergeModal(true)
  }

  const handleMerge = async (sourceId, targetId, keepSourceCover) => {
    setMerging(true)
    try {
      const response = await fetch('/api/books/merge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourceBookId: sourceId, targetBookId: targetId, keepSourceCover })
      })

      const data = await response.json()

      if (!response.ok) {
        showError(data.error || 'Failed to merge books')
        return
      }

      // Build success message with merged quote details
      const totalProcessed = (data.movedQuotes || 0) + (data.relinkedQuotes || 0)
      const parts = []
      if (data.movedQuotes > 0) parts.push(`${data.movedQuotes} moved`)
      if (data.relinkedQuotes > 0) parts.push(`${data.relinkedQuotes} relinked`)
      if (data.skippedDuplicates > 0) parts.push(`${data.skippedDuplicates} skipped (duplicates)`)

      const message = totalProcessed > 0
        ? `Merged ${totalProcessed} quote${totalProcessed !== 1 ? 's' : ''} into "${data.targetBook.title}"${parts.length ? ` (${parts.join(', ')})` : ''}`
        : `Books consolidated into "${data.targetBook.title}"`

      showSuccess(message)

      // Refresh data
      setShowMergeModal(false)

      // Small delay to ensure database consistency before refreshing
      await new Promise(resolve => setTimeout(resolve, 150))

      await fetchBooksWithQuotes()
      await fetchDuplicates()
    } catch (error) {
      devError('Merge error:', error)
      showError('Failed to merge books')
    } finally {
      setMerging(false)
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Please sign in to view your books
          </h1>
          <Link
            href="/auth/login"
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Sign In
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-8">
            <div className="mb-4 md:mb-0">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                My Books
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Books from your quote collection
              </p>
            </div>
            
            {/* Search Bar */}
            <div className="relative max-w-md">
              <input
                type="text"
                placeholder="Search books..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 pl-10 pr-4 border border-gray-300 dark:border-gray-600 rounded-lg 
                         bg-white dark:bg-gray-800 text-gray-900 dark:text-white
                         focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <svg
                className="absolute left-3 top-2.5 h-5 w-5 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
          </div>

          {/* Stats */}
          {!loading && filteredBooks.length > 0 && (
            <div className="mb-8 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {filteredBooks.length}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  {filteredBooks.length === 1 ? 'Book' : 'Books'}
                </div>
              </div>
              
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {filteredBooks.reduce((sum, book) => sum + book.quoteCount, 0)}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Total Quotes
                </div>
              </div>
              
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                  {filteredBooks.length > 0 ? Math.round(filteredBooks.reduce((sum, book) => sum + book.quoteCount, 0) / filteredBooks.length) : 0}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Avg Quotes/Book
                </div>
              </div>
            </div>
          )}

          {/* Duplicate Detection Banner */}
          {!loading && activeDuplicates.length > 0 && (
            <div className="mb-8">
              {activeDuplicates.map((group, index) => (
                <div
                  key={getDuplicateKey(group)}
                  className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4 mb-3"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3">
                      {/* Warning Icon */}
                      <div className="flex-shrink-0 mt-0.5">
                        <svg className="w-5 h-5 text-amber-600 dark:text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                      </div>

                      <div>
                        <h4 className="text-sm font-medium text-amber-800 dark:text-amber-200">
                          Possible duplicate found
                        </h4>
                        <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                          <strong>&ldquo;{group.books[0]?.title}&rdquo;</strong> appears {group.books.length} times in your collection.
                          Would you like to merge them?
                        </p>

                        {/* Mini book previews */}
                        <div className="flex items-center space-x-2 mt-3">
                          {group.books.slice(0, 3).map((book, bookIndex) => (
                            <div key={book.id} className="flex items-center space-x-1">
                              {bookIndex > 0 && (
                                <span className="text-amber-600 dark:text-amber-400 text-xs">+</span>
                              )}
                              <div className="relative w-8 h-12 rounded overflow-hidden shadow-sm">
                                {getBookCoverUrl(book) ? (
                                  <Image
                                    src={getBookCoverUrl(book)}
                                    alt={book.title}
                                    fill
                                    className="object-cover"
                                    sizes="32px"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-gray-200 dark:bg-gray-600" />
                                )}
                              </div>
                              <span className="text-xs text-amber-600 dark:text-amber-400">
                                {book.quoteCount} {book.quoteCount === 1 ? 'quote' : 'quotes'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center space-x-2 ml-4">
                      <button
                        onClick={() => openMergeModal(group)}
                        className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium rounded-md transition-colors"
                      >
                        Merge
                      </button>
                      <button
                        onClick={() => dismissDuplicate(group)}
                        className="p-1.5 text-amber-600 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/40 rounded-md transition-colors"
                        title="Dismiss"
                      >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
            </div>
          )}

          {/* Books Grid */}
          {!loading && filteredBooks.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {filteredBooks.map((book) => (
                <Link
                  key={book.id}
                  href={`/books/${book.id}`}
                  className="group cursor-pointer"
                >
                  <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-all duration-300 group-hover:scale-105">
                    {/* Book Cover */}
                    <div className="aspect-[2/3] bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800 relative overflow-hidden">
                      {getBookCoverUrl(book) ? (
                        <Image
                          src={getBookCoverUrl(book)}
                          alt={book.title}
                          fill
                          className="object-cover"
                          sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 25vw, 20vw"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <svg
                            className="w-12 h-12 text-gray-400"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                      )}
                      
                      {/* Quote Count Badge */}
                      <div className="absolute top-2 right-2">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
                          {book.quoteCount} {book.quoteCount === 1 ? 'quote' : 'quotes'}
                        </span>
                      </div>
                    </div>

                    {/* Book Info */}
                    <div className="p-4">
                      <h3 className="font-semibold text-gray-900 dark:text-white text-sm mb-1 line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {book.title}
                      </h3>
                      <p className="text-gray-600 dark:text-gray-400 text-xs line-clamp-1">
                        {book.author}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Empty State */}
          {!loading && filteredBooks.length === 0 && !searchQuery && (
            <div className="text-center py-12">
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
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No books yet
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Add quotes from books to see them appear here
              </p>
              <div className="space-x-4">
                <Link
                  href="/quotes/new"
                  className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  Add Quote
                </Link>
                <Link
                  href="/explore"
                  className="inline-block px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors font-medium"
                >
                  Explore Quotes
                </Link>
              </div>
            </div>
          )}

          {/* Search Empty State */}
          {!loading && filteredBooks.length === 0 && searchQuery && (
            <div className="text-center py-12">
              <p className="text-gray-600 dark:text-gray-400 text-lg">
                No books found for &ldquo;{searchQuery}&rdquo;
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Merge Modal */}
      {showMergeModal && mergeBooks.source && mergeBooks.target && (
        <MergeBookModal
          sourceBook={mergeBooks.source}
          targetBook={mergeBooks.target}
          recommendedId={mergeBooks.recommended}
          onMerge={handleMerge}
          onClose={() => setShowMergeModal(false)}
          loading={merging}
        />
      )}
    </div>
  )
}