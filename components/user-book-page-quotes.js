'use client'

import { useState } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useFetchUserLikes } from '@/hooks/useFetchUserLikes'
import { OptimizedMasonry } from '@/components/optimized-masonry'

// Default font size class for book page quotes
const getQuoteFontSizeClass = () => 'text-base'

/**
 * UserBookPageQuotes - Displays quotes in masonry layout for book pages
 *
 * Used by both:
 * - /books/[id] (user's personal book page) with edit/delete enabled
 * - /book/[slug] (SEO public page) via BookPageQuotes wrapper with isPublicView=true
 */
export function UserBookPageQuotes({
  quotes,
  book,
  onEditSubmit,
  onDeleteRequest,
  onQuoteRemoved,
  isPublicView = false
}) {
  const { user, supabase } = useAuth()
  const { userLikedQuoteIds } = useFetchUserLikes(user, supabase)

  // Edit state - only used when not in public view
  const [editingQuote, setEditingQuote] = useState(null)
  const [editFormData, setEditFormData] = useState({
    content: '',
    pageNumber: '',
    isPublic: true
  })

  // Transform quotes to match OptimizedMasonry expected format
  const formattedQuotes = quotes.map((quote) => ({
    ...quote,
    books: {
      title: book.title,
      author: book.author,
      thumbnail_url: book.thumbnail_url || book.cover_url
    }
  }))

  const handleEdit = (quote) => {
    if (!quote.canEdit) return
    setEditingQuote(quote.id)
    setEditFormData({
      content: quote.content,
      pageNumber: quote.page_number || '',
      isPublic: quote.is_public
    })
  }

  const handleEditSubmit = async (quoteId) => {
    if (!onEditSubmit) return
    const success = await onEditSubmit(quoteId, editFormData)
    if (success) {
      setEditingQuote(null)
      setEditFormData({ content: '', pageNumber: '', isPublic: true })
    }
  }

  const handleEditCancel = () => {
    setEditingQuote(null)
    setEditFormData({ content: '', pageNumber: '', isPublic: true })
  }

  const handleEditFormChange = (newFormData) => {
    setEditFormData(newFormData)
  }

  return (
    <OptimizedMasonry
      quotes={formattedQuotes}
      loading={false}
      onEdit={isPublicView ? undefined : handleEdit}
      onDelete={isPublicView ? undefined : onDeleteRequest}
      editingQuote={isPublicView ? null : editingQuote}
      editFormData={isPublicView ? undefined : editFormData}
      onEditSubmit={isPublicView ? undefined : handleEditSubmit}
      onEditCancel={isPublicView ? undefined : handleEditCancel}
      onEditFormChange={isPublicView ? undefined : handleEditFormChange}
      getQuoteFontSizeClass={getQuoteFontSizeClass}
      isPublicView={isPublicView}
      userLikedQuoteIds={userLikedQuoteIds}
      onUnsave={onQuoteRemoved}
      showBookHeader={false}
      showBookInfo={false}
      disableProgressiveLoading={true}
    />
  )
}
