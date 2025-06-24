'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useToast } from '@/hooks/useToast'
import { OptimizedMasonry } from '@/components/optimized-masonry'
import Link from 'next/link'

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

          {/* Optimized Masonry Grid with progressive loading and LCP optimization */}
          <OptimizedMasonry
            quotes={quotes}
            loading={loading}
            onEdit={handleEdit}
            onDelete={setDeleteConfirm}
            editingQuote={editingQuote}
            editFormData={editFormData}
            onEditSubmit={handleSaveEdit}
            onEditCancel={handleCancelEdit}
            onEditFormChange={setEditFormData}
            getQuoteFontSizeClass={getQuoteFontSizeClass}
            isPublicView={false}
          />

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