'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useToast } from '@/hooks/useToast'
import { OptimizedMasonry } from '@/components/optimized-masonry'
import Link from 'next/link'

export default function QuotesPage() {
  // Use profile from auth context instead of fetching separately
  const { user, profile, supabase } = useAuth()
  const { showSuccess, showError } = useToast()
  const [quotes, setQuotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingQuote, setEditingQuote] = useState(null)
  const [editFormData, setEditFormData] = useState({
    content: '',
    pageNumber: '',
    isPublic: true
  })
  // Track user's liked quotes
  const [userLikedQuoteIds, setUserLikedQuoteIds] = useState(new Set())

  /**
   * Fetch user's liked quote IDs to show liked state
   */
  const fetchUserLikes = useCallback(async () => {
    if (!user || !supabase) return

    try {
      const { data: likes } = await supabase
        .from('user_likes')
        .select('quote_id')
        .eq('user_id', user.id)

      if (likes) {
        setUserLikedQuoteIds(new Set(likes.map(l => l.quote_id)))
      }
    } catch (error) {
      console.error('Error fetching user likes:', error)
    }
  }, [user, supabase])

  useEffect(() => {
    if (user && supabase) {
      fetchQuotes()
      fetchUserLikes()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  /**
   * Fetch user's saved quotes from user_saves junction table
   * This includes both user-created quotes and saved crawled quotes
   */
  const fetchQuotes = async () => {
    try {
      const quotesPerPage = profile?.quotes_per_page || 10

      // Query user_saves to get all quotes the user has saved
      const { data: saves, error } = await supabase
        .from('user_saves')
        .select(`
          id,
          notes,
          created_at,
          quotes (
            id,
            content,
            page_number,
            is_public,
            source,
            save_count,
            like_count,
            created_at,
            user_id,
            books (
              id,
              title,
              author,
              cover_url,
              thumbnail_url
            )
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(quotesPerPage)

      if (error) {
        console.error('Error fetching quotes:', error)
        return
      }

      // Transform to match expected quote format
      const transformedQuotes = (saves || []).map(save => ({
        ...save.quotes,
        save_id: save.id, // Keep track of the user_save ID for deletion
        user_notes: save.notes,
        saved_at: save.created_at,
        // For user's own quotes (source='user' and user_id matches), allow editing
        canEdit: save.quotes?.source === 'user' && save.quotes?.user_id === user.id
      }))

      setQuotes(transformedQuotes)
    } catch (error) {
      console.error('Error fetching quotes:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (quote) => {
    // Only allow editing user's own quotes
    if (!quote.canEdit) {
      showError("You can only edit quotes you created")
      return
    }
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

  /**
   * Handle unsave - remove quote from local state immediately
   * Called by SaveButton when user clicks to unsave
   */
  const handleUnsave = (quoteId) => {
    setQuotes(prev => prev.filter(q => q.id !== quoteId))
    showSuccess('Quote removed from collection')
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
            editingQuote={editingQuote}
            editFormData={editFormData}
            onEditSubmit={handleSaveEdit}
            onEditCancel={handleCancelEdit}
            onEditFormChange={setEditFormData}
            getQuoteFontSizeClass={getQuoteFontSizeClass}
            isPublicView={false}
            userLikedQuoteIds={userLikedQuoteIds}
            onUnsave={handleUnsave}
          />

          {/* Empty State */}
          {!loading && quotes.length === 0 && (
            <div className="text-center py-12">
              <svg className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No quotes yet</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Start building your collection by adding quotes or exploring our library.
              </p>
              <div className="flex justify-center space-x-4">
                <Link
                  href="/quotes/new"
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Add Quote
                </Link>
                <Link
                  href="/explore"
                  className="px-6 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                >
                  Explore Library
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
