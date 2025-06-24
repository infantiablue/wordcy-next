'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useToast } from '@/hooks/useToast'
import Link from 'next/link'
import Image from 'next/image'

export default function QuotesPage() {
  const { user, supabase } = useAuth()
  const { showSuccess, showError, ToastContainer } = useToast()
  const [quotes, setQuotes] = useState([])
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editingQuote, setEditingQuote] = useState(null)
  const [editFormData, setEditFormData] = useState({
    content: '',
    pageNumber: '',
    isPublic: true
  })
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  useEffect(() => {
    if (user && supabase) {
      fetchProfile()
    }
  }, [user, supabase])

  useEffect(() => {
    if (user && supabase && profile) {
      fetchQuotes()
    }
  }, [user, supabase, profile])

  const getQuoteFontSizeClass = () => {
    const fontSize = profile?.quote_font_size || 'medium'
    switch (fontSize) {
      case 'large':
        return 'text-lg'
      case 'extra-large':
        return 'text-xl'
      default:
        return 'text-md'
    }
  }

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching profile:', error)
        return
      }

      setProfile(data)
    } catch (error) {
      console.error('Error fetching profile:', error)
    }
  }

  const fetchQuotes = async () => {
    try {
      const quotesPerPage = profile?.quotes_per_page || 10
      const { data, error } = await supabase
        .from('quotes')
        .select(`
          *,
          books (
            id,
            title,
            author,
            cover_url,
            thumbnail_url
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(quotesPerPage)

      if (error) {
        console.error('Error fetching quotes:', error)
        return
      }

      setQuotes(data || [])
    } catch (error) {
      console.error('Error fetching quotes:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (quote) => {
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
        console.error('Error updating quote:', error)
        showError('Failed to update quote')
        return
      }

      setEditingQuote(null)
      showSuccess('Quote updated successfully!')
      fetchQuotes()
    } catch (error) {
      console.error('Error updating quote:', error)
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
        console.error('Error deleting quote:', error)
        showError('Failed to delete quote')
        return
      }

      setDeleteConfirm(null)
      showSuccess('Quote deleted successfully!')
      fetchQuotes()
    } catch (error) {
      console.error('Error deleting quote:', error)
      showError('Failed to delete quote')
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Please sign in to view your quotes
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
      <ToastContainer />
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                My Quotes
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Your personal collection of favorite quotes {profile && `(showing ${profile.quotes_per_page || 10} quotes)`}
              </p>
            </div>
            <Link
              href="/quotes/new"
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Add New Quote
            </Link>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
            </div>
          )}

          {/* CSS Masonry Grid */}
          {!loading && quotes.length > 0 && (
            <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
              {quotes.map((quote) => (
                <div
                  key={quote.id}
                  className="break-inside-avoid mb-6 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-all duration-300 hover:scale-[1.02]"
                >
                  {/* Book Cover Header */}
                  {quote.books?.thumbnail_url ? (
                    <div className="relative h-32 bg-gradient-to-r from-blue-500 to-purple-600">
                      <div className="absolute bottom-0 left-4">
                        {quote.books.thumbnail_url.includes('supabase') ? (
                          <Image
                            src={quote.books.thumbnail_url}
                            alt={quote.books.title}
                            width={80}
                            height={120}
                            className="shadow-lg rounded object-cover"
                          />
                        ) : (
                          <img
                            src={quote.books.thumbnail_url}
                            alt={quote.books.title}
                            className="w-20 h-30 shadow-lg rounded object-cover"
                            style={{ width: '80px', height: '120px' }}
                            onError={(e) => {
                              e.target.style.display = 'none'
                            }}
                          />
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="relative h-32 bg-gradient-to-r from-blue-500 to-purple-600">
                      <div className="absolute bottom-0 left-4">
                        <div className="w-20 h-30 bg-gradient-to-br from-gray-600 via-purple-600 to-indigo-700 text-white rounded-lg shadow-lg flex items-center justify-center text-xs font-bold">
                          <div className="text-center">
                            <div>BOOK</div>
                            <div className="text-[10px] opacity-75">{quote.books?.title?.slice(0, 10) || 'Quote'}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="p-6">
                    {/* Quote Content */}
                    {editingQuote === quote.id ? (
                      <div className="space-y-4">
                        <textarea
                          value={editFormData.content}
                          onChange={(e) => setEditFormData({ ...editFormData, content: e.target.value })}
                          rows={3}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                        
                        <div className="flex space-x-2">
                          <input
                            type="number"
                            placeholder="Page"
                            value={editFormData.pageNumber}
                            onChange={(e) => setEditFormData({ ...editFormData, pageNumber: e.target.value })}
                            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
                            className="flex-1 px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm"
                          >
                            Save
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            className="flex-1 px-3 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors text-sm"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <blockquote className={`text-gray-900 dark:text-white mb-4 ${getQuoteFontSizeClass()} leading-relaxed italic`}>
                          "{quote.content}"
                        </blockquote>
                        
                        <div className="border-t border-gray-200 dark:border-gray-600 pt-4">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <p className="font-semibold text-gray-900 dark:text-white">
                                {quote.books?.author}
                              </p>
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                {quote.books?.title}
                              </p>
                              {quote.page_number && (
                                <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                                  Page {quote.page_number}
                                </p>
                              )}
                            </div>
                            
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
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleEdit(quote)}
                              className="flex-1 px-3 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-md hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors text-sm font-medium"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(quote.id)}
                              className="flex-1 px-3 py-2 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-md hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors text-sm font-medium"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Empty State */}
          {!loading && quotes.length === 0 && (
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
                No quotes yet
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Start building your collection by adding your first quote
              </p>
              <Link
                href="/quotes/new"
                className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Add Your First Quote
              </Link>
            </div>
          )}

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