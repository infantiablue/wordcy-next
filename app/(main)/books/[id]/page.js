'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useToast } from '@/hooks/useToast'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { getBookCoverUrl, devError } from '@/lib/utils'
import { UserBookPageQuotes } from '@/components/user-book-page-quotes'

export default function BookDetailPage() {
  const { user, supabase } = useAuth()
  const { showSuccess, showError } = useToast()
  const params = useParams()
  const bookId = params.id

  const [book, setBook] = useState(null)
  const [quotes, setQuotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  useEffect(() => {
    if (user && supabase && bookId) {
      fetchBookAndQuotes()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, supabase, bookId])

  const fetchBookAndQuotes = async () => {
    try {
      // Fetch book details
      const { data: bookData, error: bookError } = await supabase
        .from('books')
        .select('*')
        .eq('id', bookId)
        .single()

      if (bookError) {
        devError('Error fetching book:', bookError)
        return
      }

      setBook(bookData)

      // Fetch user's saved quotes for this book via user_saves
      // This includes both user-created quotes and saved crawled quotes
      const { data: savesData, error: savesError } = await supabase
        .from('user_saves')
        .select(`
          id,
          created_at,
          quotes (
            id,
            content,
            page_number,
            is_public,
            source,
            user_id,
            book_id,
            created_at,
            like_count,
            save_count
          )
        `)
        .eq('user_id', user.id)

      if (savesError) {
        devError('Error fetching quotes:', savesError)
        return
      }

      // Filter for this book and add canEdit flag
      const quotesData = savesData
        ?.filter(save => save.quotes?.book_id === bookId)
        .map(save => ({
          ...save.quotes,
          save_id: save.id,
          saved_at: save.created_at,
          // Only user-created quotes (source='user' and user_id matches) can be edited/deleted
          canEdit: save.quotes?.source === 'user' && save.quotes?.user_id === user.id
        }))
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)) || []

      setQuotes(quotesData)
    } catch (error) {
      devError('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEditSubmit = async (quoteId, formData) => {
    try {
      const { error } = await supabase
        .from('quotes')
        .update({
          content: formData.content,
          page_number: formData.pageNumber ? parseInt(formData.pageNumber) : null,
          is_public: formData.isPublic
        })
        .eq('id', quoteId)
        .eq('user_id', user.id)

      if (error) {
        devError('Error updating quote:', error)
        showError('Failed to update quote')
        return false
      }

      showSuccess('Quote updated successfully!')
      fetchBookAndQuotes()
      return true
    } catch (error) {
      devError('Error updating quote:', error)
      showError('Failed to update quote')
      return false
    }
  }

  const handleDelete = async (quoteId) => {
    try {
      const { error } = await supabase
        .from('quotes')
        .delete()
        .eq('id', quoteId)
        .eq('user_id', user.id)

      if (error) {
        devError('Error deleting quote:', error)
        showError('Failed to delete quote')
        return
      }

      setDeleteConfirm(null)
      showSuccess('Quote deleted successfully!')
      fetchBookAndQuotes()
    } catch (error) {
      devError('Error deleting quote:', error)
      showError('Failed to delete quote')
    }
  }

  const handleQuoteRemoved = (quoteId) => {
    setQuotes(prev => prev.filter(q => q.id !== quoteId))
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Please sign in to view book details
          </h1>
          <Link
            href="/auth/login"
            className="inline-block px-6 py-3 bg-amber-700 text-white rounded-lg hover:bg-amber-800 transition-colors"
          >
            Sign In
          </Link>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-amber-500"></div>
      </div>
    )
  }

  if (!book) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Book not found
          </h1>
          <Link
            href="/books"
            className="inline-block px-6 py-3 bg-amber-700 text-white rounded-lg hover:bg-amber-800 transition-colors"
          >
            Back to Books
          </Link>
        </div>
      </div>
    )
  }

  const coverUrl = getBookCoverUrl(book)

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Back Button */}
          <Link
            href="/books"
            className="inline-flex items-center text-amber-700 dark:text-amber-300 hover:text-amber-800 dark:hover:text-amber-200 mb-6"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Books
          </Link>

          {/* Book Header - Matching /book/[slug] design */}
          <header className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-8">
            <div className="flex flex-col sm:flex-row gap-6">
              {/* Book Cover */}
              <div className="flex-shrink-0 mx-auto sm:mx-0">
                {coverUrl ? (
                  <Image
                    src={coverUrl}
                    alt={book.title}
                    width={160}
                    height={240}
                    priority
                    className="rounded-lg shadow-lg object-cover"
                    style={{ width: 160, height: 240 }}
                    unoptimized={coverUrl?.includes('books.google') || coverUrl?.includes('googleusercontent')}
                  />
                ) : (
                  <div
                    className="w-40 h-60 bg-gradient-to-br from-amber-500 to-orange-600 rounded-lg shadow-lg flex items-center justify-center"
                  >
                    <span className="text-5xl text-white">📖</span>
                  </div>
                )}
              </div>

              {/* Book Details */}
              <div className="flex-1 text-center sm:text-left">
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-2">
                  {book.title}
                </h1>
                <p className="text-lg text-gray-700 dark:text-gray-300 mb-2">
                  by {book.author}
                </p>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  {quotes.length} quote{quotes.length !== 1 ? 's' : ''} saved
                </p>

                {/* Book metadata */}
                <div className="flex flex-wrap gap-4 text-sm text-gray-500 dark:text-gray-400 justify-center sm:justify-start">
                  {book.publication_year && (
                    <span>Published: {book.publication_year}</span>
                  )}
                  {book.page_count && (
                    <span>{book.page_count} pages</span>
                  )}
                  {book.publisher && (
                    <span>{book.publisher}</span>
                  )}
                </div>

                {/* ISBN if available */}
                {(book.isbn || book.isbn_13) && (
                  <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">
                    ISBN: {book.isbn_13 || book.isbn}
                  </p>
                )}

                {/* Add Quote Button */}
                <div className="mt-4 flex justify-center sm:justify-start">
                  <Link
                    href={`/quotes/new?bookId=${book.id}`}
                    className="inline-flex items-center px-4 py-2 bg-amber-700 text-white rounded-lg hover:bg-amber-800 transition-colors font-medium"
                  >
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Add Quote
                  </Link>
                </div>
              </div>
            </div>

            {/* Book description if available */}
            {book.description && (
              <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed line-clamp-4">
                  {book.description}
                </p>
              </div>
            )}
          </header>

          {/* Quotes Section */}
          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Your Quotes from &ldquo;{book.title}&rdquo;
            </h2>

            {quotes.length > 0 ? (
              <UserBookPageQuotes
                quotes={quotes}
                book={{
                  title: book.title,
                  author: book.author,
                  thumbnail_url: book.thumbnail_url,
                  cover_url: book.cover_url
                }}
                onEditSubmit={handleEditSubmit}
                onDeleteRequest={(quoteId) => setDeleteConfirm(quoteId)}
                onQuoteRemoved={handleQuoteRemoved}
              />
            ) : (
              <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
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
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No quotes from this book yet
                </h3>
                <p className="text-gray-700 dark:text-gray-300 mb-6">
                  Add your first quote from &ldquo;{book.title}&rdquo;
                </p>
                <Link
                  href={`/quotes/new?bookId=${book.id}`}
                  className="inline-block px-6 py-3 bg-amber-700 text-white rounded-lg hover:bg-amber-800 transition-colors font-medium"
                >
                  Add Quote
                </Link>
              </div>
            )}
          </section>

          {/* Back to Books */}
          <div className="mt-8 text-center">
            <Link
              href="/books"
              className="text-amber-700 dark:text-amber-300 hover:underline"
            >
              ← Back to your books
            </Link>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md mx-4 shadow-xl">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
              Delete Quote
            </h3>
            <p className="text-gray-700 dark:text-gray-300 mb-6">
              Are you sure you want to delete this quote? This action cannot be undone.
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
