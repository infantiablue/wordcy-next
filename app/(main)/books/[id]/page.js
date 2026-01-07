'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useToast } from '@/hooks/useToast'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { getBookCoverUrl, getWordCount, devError } from '@/lib/utils'
import { LikeButton } from '@/components/like-button'
import { SaveButton } from '@/components/save-button'
import ShareButton from '@/components/share-button'
import { useFetchUserLikes } from '@/hooks/useFetchUserLikes'

export default function BookDetailPage() {
  const { user, supabase } = useAuth()
  const { showSuccess, showError } = useToast()
  const params = useParams()
  const bookId = params.id
  
  const [book, setBook] = useState(null)
  const [quotes, setQuotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingQuote, setEditingQuote] = useState(null)
  const [editFormData, setEditFormData] = useState({
    content: '',
    pageNumber: '',
    isPublic: true
  })
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  // Track user's liked quotes using shared hook
  const { userLikedQuoteIds } = useFetchUserLikes(user, supabase)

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

  const handleEdit = (quote) => {
    // Only allow editing user-created quotes
    if (!quote.canEdit) return
    setEditingQuote(quote.id)
    setEditFormData({
      content: quote.content,
      pageNumber: quote.page_number || '',
      isPublic: quote.is_public
    })
  }

  const handleSaveEdit = async (quoteId) => {
    try {
      const { error } = await supabase
        .from('quotes')
        .update({
          content: editFormData.content,
          page_number: editFormData.pageNumber ? parseInt(editFormData.pageNumber) : null,
          is_public: editFormData.isPublic
        })
        .eq('id', quoteId)
        .eq('user_id', user.id)

      if (error) {
        devError('Error updating quote:', error)
        showError('Failed to update quote')
        return
      }

      setEditingQuote(null)
      showSuccess('Quote updated successfully!')
      fetchBookAndQuotes()
    } catch (error) {
      devError('Error updating quote:', error)
      showError('Failed to update quote')
    }
  }

  const handleCancelEdit = () => {
    setEditingQuote(null)
    setEditFormData({ content: '', pageNumber: '', isPublic: true })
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

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Please sign in to view book details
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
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
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Back to Books
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Back Button */}
          <Link
            href="/books"
            className="inline-flex items-center text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 mb-6"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Books
          </Link>

          {/* Book Header */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-8">
            <div className="flex flex-col md:flex-row gap-6">
              {/* Book Cover */}
              <div className="flex-shrink-0">
                <div className="w-32 h-48 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800 rounded-lg overflow-hidden relative">
                  {getBookCoverUrl(book) ? (
                    <Image
                      src={getBookCoverUrl(book)}
                      alt={book.title}
                      fill
                      className="object-cover"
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
                </div>
              </div>

              {/* Book Info */}
              <div className="flex-grow">
                <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-2">
                  {book.title}
                </h1>
                <p className="text-lg text-gray-600 dark:text-gray-400 mb-4">
                  by {book.author}
                </p>
                
                {/* Stats */}
                <div className="flex flex-wrap gap-4 text-sm">
                  <div className="bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 px-3 py-1 rounded-full">
                    {quotes.length} {quotes.length === 1 ? 'quote' : 'quotes'}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-2">
                <Link
                  href={`/quotes/new?bookId=${book.id}`}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-center font-medium"
                >
                  Add Quote
                </Link>
              </div>
            </div>
          </div>

          {/* Quotes Section */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
              Your Quotes from this Book
            </h2>

            {quotes.length > 0 ? (
              <div className="space-y-6">
                {quotes.map((quote) => (
                  <div
                    key={quote.id}
                    className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6"
                  >
                    {editingQuote === quote.id ? (
                      <div className="space-y-4">
                        <textarea
                          value={editFormData.content}
                          onChange={(e) => setEditFormData({ ...editFormData, content: e.target.value })}
                          rows={4}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                                   bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                                   focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                        
                        <div className="flex space-x-4">
                          <input
                            type="number"
                            placeholder="Page number"
                            value={editFormData.pageNumber}
                            onChange={(e) => setEditFormData({ ...editFormData, pageNumber: e.target.value })}
                            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                                     bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                                     focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          />
                          
                          <label className="flex items-center">
                            <input
                              type="checkbox"
                              checked={editFormData.isPublic}
                              onChange={(e) => setEditFormData({ ...editFormData, isPublic: e.target.checked })}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">Public</span>
                          </label>
                        </div>

                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleSaveEdit(quote.id)}
                            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                          >
                            Save
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <blockquote className="text-lg text-gray-900 dark:text-white mb-4 leading-relaxed italic">
                          &ldquo;{quote.content}&rdquo;
                        </blockquote>
                        
                        {/* Metadata Footer */}
                        <div className="border-t border-gray-100 dark:border-gray-700 pt-3 mt-4">
                          <div className="flex items-center justify-between">
                            {/* Left: Like + Save + Share + Edit/Delete */}
                            <div className="flex items-center gap-3">
                              <LikeButton
                                quoteId={quote.id}
                                initialCount={quote.like_count || 0}
                                initialLiked={userLikedQuoteIds.has(quote.id)}
                                size="sm"
                              />
                              <SaveButton
                                quoteId={quote.id}
                                initialCount={quote.save_count || 0}
                                initialSaved={true}
                                size="sm"
                                onUnsave={(quoteId) => setQuotes(prev => prev.filter(q => q.id !== quoteId))}
                              />
                              <ShareButton
                                quote={quote}
                                book={book}
                                quoteId={quote.is_public ? quote.id : null}
                                size="sm"
                              />
                              {quote.canEdit && (
                                <>
                                  <button
                                    onClick={() => handleEdit(quote)}
                                    className="p-1.5 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-amber-100 dark:hover:bg-amber-900/30 group transition-colors cursor-pointer"
                                    title="Edit quote"
                                  >
                                    <svg className="w-4 h-4 text-gray-500 dark:text-gray-400 group-hover:text-amber-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                    </svg>
                                  </button>
                                  <button
                                    onClick={() => setDeleteConfirm(quote.id)}
                                    className="p-1.5 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-red-100 dark:hover:bg-red-900/30 group transition-colors cursor-pointer"
                                    title="Delete quote"
                                  >
                                    <svg className="w-4 h-4 text-gray-500 dark:text-gray-400 group-hover:text-red-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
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
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            ) : (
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
                    d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z"
                  />
                </svg>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No quotes from this book yet
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  Add your first quote from &ldquo;{book.title}&rdquo;
                </p>
                <Link
                  href={`/quotes/new?bookId=${book.id}`}
                  className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  Add Quote
                </Link>
              </div>
            )}
          </div>

          {/* Delete Confirmation Modal */}
          {deleteConfirm && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md mx-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                  Delete Quote
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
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
      </div>
    </div>
  )
}