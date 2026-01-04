'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useToast } from '@/hooks/useToast'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { isAdmin } from '@/lib/admin'

export default function CrawledContentPage() {
  const { user } = useAuth()
  const { showSuccess, showError } = useToast()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [books, setBooks] = useState([])
  const [stats, setStats] = useState({ totalQuotes: 0, totalBooks: 0 })
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState('created_at')
  const [expandedBooks, setExpandedBooks] = useState({})
  const [editingQuote, setEditingQuote] = useState(null)
  const [editingBookMeta, setEditingBookMeta] = useState(null)
  const [deletingQuote, setDeletingQuote] = useState(null)
  const [deletingBook, setDeletingBook] = useState(null)

  useEffect(() => {
    if (!user) {
      router.push('/auth/login')
      return
    }

    if (!isAdmin(user.email)) {
      router.push('/dashboard')
      return
    }

    setLoading(false)
    fetchCrawledContent()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, router])

  const fetchCrawledContent = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (searchTerm) params.set('search', searchTerm)
      params.set('sortBy', sortBy)

      const response = await fetch(`/api/admin/crawled-quotes?${params}`)
      const data = await response.json()

      if (data.success) {
        setBooks(data.books)
        setStats({
          totalQuotes: data.totalQuotes,
          totalBooks: data.totalBooks
        })
      } else {
        showError(data.error || 'Failed to fetch crawled content')
      }
    } catch (error) {
      console.error('Error fetching crawled content:', error)
      showError('Failed to fetch crawled content')
    }
  }, [searchTerm, sortBy, showError])

  useEffect(() => {
    if (!loading) {
      const debounce = setTimeout(() => {
        fetchCrawledContent()
      }, 300)
      return () => clearTimeout(debounce)
    }
  }, [loading, fetchCrawledContent])

  const toggleBookExpand = (key) => {
    setExpandedBooks(prev => ({
      ...prev,
      [key]: !prev[key]
    }))
  }

  const handleEditQuote = (quote) => {
    setEditingQuote({
      id: quote.id,
      content: quote.content,
      author: quote.author,
      book_title: quote.book_title,
      page_number: quote.page_number || ''
    })
  }

  const handleSaveQuote = async () => {
    if (!editingQuote) return

    try {
      const response = await fetch('/api/admin/crawled-quotes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quoteId: editingQuote.id,
          updateData: {
            content: editingQuote.content,
            author: editingQuote.author,
            book_title: editingQuote.book_title,
            page_number: editingQuote.page_number || null
          }
        })
      })

      const data = await response.json()
      if (data.success) {
        showSuccess('Quote updated successfully')
        setEditingQuote(null)
        fetchCrawledContent()
      } else {
        showError(data.error || 'Failed to update quote')
      }
    } catch (error) {
      console.error('Error updating quote:', error)
      showError('Failed to update quote')
    }
  }

  const handleEditBookMeta = (book) => {
    setEditingBookMeta({
      book_title: book.book_title,
      author: book.author,
      book_cover_url: book.book_cover_url || '',
      isbn: book.isbn || '',
      publication_year: book.publication_year || ''
    })
  }

  const handleSaveBookMeta = async () => {
    if (!editingBookMeta) return

    try {
      const response = await fetch('/api/admin/crawled-quotes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bulkUpdate: {
            bookTitle: editingBookMeta.book_title,
            author: editingBookMeta.author,
            newData: {
              book_cover_url: editingBookMeta.book_cover_url || null,
              isbn: editingBookMeta.isbn || null,
              publication_year: editingBookMeta.publication_year ? parseInt(editingBookMeta.publication_year) : null
            }
          }
        })
      })

      const data = await response.json()
      if (data.success) {
        showSuccess(`Updated metadata for ${data.updatedCount} quotes`)
        setEditingBookMeta(null)
        fetchCrawledContent()
      } else {
        showError(data.error || 'Failed to update book metadata')
      }
    } catch (error) {
      console.error('Error updating book metadata:', error)
      showError('Failed to update book metadata')
    }
  }

  const handleDeleteQuote = async () => {
    if (!deletingQuote) return

    try {
      const response = await fetch('/api/admin/crawled-quotes', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quoteId: deletingQuote.id })
      })

      const data = await response.json()
      if (data.success) {
        showSuccess('Quote deleted successfully')
        setDeletingQuote(null)
        fetchCrawledContent()
      } else {
        showError(data.error || 'Failed to delete quote')
      }
    } catch (error) {
      console.error('Error deleting quote:', error)
      showError('Failed to delete quote')
    }
  }

  const handleDeleteBook = async () => {
    if (!deletingBook) return

    try {
      const response = await fetch('/api/admin/crawled-quotes', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bulkDelete: {
            bookId: deletingBook.book_id,
            bookTitle: deletingBook.book_title,
            author: deletingBook.author
          }
        })
      })

      const data = await response.json()
      if (data.success) {
        showSuccess(`Deleted all ${data.deletedCount} quotes for "${deletingBook.book_title}"`)
        setDeletingBook(null)
        fetchCrawledContent()
      } else {
        showError(data.error || 'Failed to delete book quotes')
      }
    } catch (error) {
      console.error('Error deleting book quotes:', error)
      showError('Failed to delete book quotes')
    }
  }

  if (!user || !isAdmin(user.email)) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            You don&apos;t have permission to access this page.
          </p>
          <Link
            href="/dashboard"
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Crawled Content</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">
                Manage quotes crawled from Goodreads
              </p>
            </div>
            <div className="flex space-x-4">
              <Link
                href="/admin"
                className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
              >
                ← Back to Admin
              </Link>
              <Link
                href="/admin/crawler"
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
              >
                Crawl New Book
              </Link>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Crawled Quotes</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalQuotes}</p>
                </div>
                <div className="p-3 bg-green-100 dark:bg-green-900 rounded-full">
                  <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Unique Books</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalBooks}</p>
                </div>
                <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-full">
                  <svg className="w-6 h-6 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Search by book title, author, or quote content..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div className="w-48">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="created_at">Recently Added</option>
                  <option value="quotes_desc">Most Quotes</option>
                  <option value="quotes_asc">Fewest Quotes</option>
                  <option value="title">Book Title</option>
                </select>
              </div>
            </div>
          </div>

          {/* Books List */}
          <div className="space-y-4">
            {books.map((book) => {
              const key = `${book.book_title}|${book.author}`
              const isExpanded = expandedBooks[key]

              return (
                <div
                  key={key}
                  className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden"
                >
                  {/* Book Header */}
                  <div
                    className="p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                    onClick={() => toggleBookExpand(key)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        {book.book_cover_url ? (
                          <img
                            src={book.book_cover_url}
                            alt={book.book_title}
                            className="w-12 h-16 object-cover rounded shadow-sm"
                            onError={(e) => {
                              e.target.style.display = 'none'
                            }}
                          />
                        ) : (
                          <div className="w-12 h-16 bg-gray-200 dark:bg-gray-600 rounded flex items-center justify-center">
                            <span className="text-xs text-gray-500 dark:text-gray-400">No Cover</span>
                          </div>
                        )}
                        <div>
                          <h3 className="font-semibold text-gray-900 dark:text-white">{book.book_title}</h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">by {book.author}</p>
                          {book.goodreads_book_id && (
                            <p className="text-xs text-gray-500 dark:text-gray-500">
                              Goodreads ID: {book.goodreads_book_id}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                          {book.quoteCount} quote{book.quoteCount !== 1 ? 's' : ''}
                        </span>
                        <div className="flex space-x-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleEditBookMeta(book)
                            }}
                            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200 text-sm font-medium"
                          >
                            Edit Meta
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setDeletingBook(book)
                            }}
                            className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-200 text-sm font-medium"
                          >
                            Delete All
                          </button>
                        </div>
                        <svg
                          className={`w-5 h-5 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Quotes */}
                  {isExpanded && (
                    <div className="border-t border-gray-200 dark:border-gray-700">
                      <div className="divide-y divide-gray-100 dark:divide-gray-700">
                        {book.quotes.map((quote) => (
                          <div key={quote.id} className="p-4 bg-gray-50 dark:bg-gray-800/50">
                            <div className="flex justify-between items-start">
                              <div className="flex-1 pr-4">
                                <p className="text-gray-900 dark:text-white text-sm leading-relaxed">
                                  &ldquo;{quote.content}&rdquo;
                                </p>
                                <div className="mt-2 flex items-center space-x-4 text-xs text-gray-500 dark:text-gray-400">
                                  {quote.page_number && <span>Page {quote.page_number}</span>}
                                  {quote.rating && <span>Rating: {quote.rating}</span>}
                                  <span>{new Date(quote.created_at).toLocaleDateString()}</span>
                                </div>
                              </div>
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => handleEditQuote(quote)}
                                  className="text-blue-600 hover:text-blue-800 dark:text-blue-400 text-sm"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => setDeletingQuote(quote)}
                                  className="text-red-600 hover:text-red-800 dark:text-red-400 text-sm"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}

            {books.length === 0 && (
              <div className="text-center py-12">
                <p className="text-gray-500 dark:text-gray-400">
                  {searchTerm ? 'No books found matching your search.' : 'No crawled content yet.'}
                </p>
                <Link
                  href="/admin/crawler"
                  className="inline-block mt-4 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  Start Crawling
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Quote Modal */}
      {editingQuote && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Edit Quote
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Quote Content
                  </label>
                  <textarea
                    value={editingQuote.content}
                    onChange={(e) => setEditingQuote({ ...editingQuote, content: e.target.value })}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Author
                    </label>
                    <input
                      type="text"
                      value={editingQuote.author}
                      onChange={(e) => setEditingQuote({ ...editingQuote, author: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Page Number
                    </label>
                    <input
                      type="number"
                      value={editingQuote.page_number}
                      onChange={(e) => setEditingQuote({ ...editingQuote, page_number: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Book Title
                  </label>
                  <input
                    type="text"
                    value={editingQuote.book_title}
                    onChange={(e) => setEditingQuote({ ...editingQuote, book_title: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                <button
                  onClick={() => setEditingQuote(null)}
                  className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveQuote}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Book Metadata Modal */}
      {editingBookMeta && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-lg w-full">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Edit Book Metadata
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Updates will apply to all quotes from &ldquo;{editingBookMeta.book_title}&rdquo;
              </p>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Cover Image URL
                  </label>
                  <input
                    type="url"
                    value={editingBookMeta.book_cover_url}
                    onChange={(e) => setEditingBookMeta({ ...editingBookMeta, book_cover_url: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    ISBN
                  </label>
                  <input
                    type="text"
                    value={editingBookMeta.isbn}
                    onChange={(e) => setEditingBookMeta({ ...editingBookMeta, isbn: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Publication Year
                  </label>
                  <input
                    type="number"
                    value={editingBookMeta.publication_year}
                    onChange={(e) => setEditingBookMeta({ ...editingBookMeta, publication_year: e.target.value })}
                    placeholder="e.g., 2020"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                <button
                  onClick={() => setEditingBookMeta(null)}
                  className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveBookMeta}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Update All Quotes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Quote Confirmation Modal */}
      {deletingQuote && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Delete Quote
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Are you sure you want to delete this quote? This action cannot be undone.
              </p>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 mb-6">
                <p className="text-sm text-gray-900 dark:text-white italic">
                  &ldquo;{deletingQuote.content.substring(0, 100)}...&rdquo;
                </p>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setDeletingQuote(null)}
                  className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteQuote}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                >
                  Delete Quote
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Book (All Quotes) Confirmation Modal */}
      {deletingBook && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Delete All Quotes
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Are you sure you want to delete <strong>all {deletingBook.quoteCount} quotes</strong> from this book?
                This action cannot be undone.
              </p>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 mb-6">
                <p className="font-medium text-gray-900 dark:text-white">{deletingBook.book_title}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">by {deletingBook.author}</p>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setDeletingBook(null)}
                  className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteBook}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                >
                  Delete All Quotes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
