'use client'

import { useAuth } from '@/components/auth-provider'
import { useFetchUserLikes } from '@/hooks/useFetchUserLikes'
import { OptimizedMasonry } from '@/components/optimized-masonry'

// Default font size class for author page quotes
const getQuoteFontSizeClass = () => 'text-base'

/**
 * AuthorPageQuotes - Public/SEO author page quote display
 * Wrapper around OptimizedMasonry with public view settings.
 * Shows book headers and info since quotes come from multiple books.
 */
export function AuthorPageQuotes({ quotes, authorName }) {
  const { user, supabase } = useAuth()
  const { userLikedQuoteIds } = useFetchUserLikes(user, supabase)

  // Transform quotes to match OptimizedMasonry expected format
  const formattedQuotes = quotes.map((quote) => ({
    ...quote,
    books: {
      title: quote.book_title,
      author: authorName,
      thumbnail_url: quote.book_thumbnail_url || quote.book_cover_url
    }
  }))

  return (
    <OptimizedMasonry
      quotes={formattedQuotes}
      loading={false}
      getQuoteFontSizeClass={getQuoteFontSizeClass}
      isPublicView={true}
      userLikedQuoteIds={userLikedQuoteIds}
      showBookHeader={true}
      showBookInfo={true}
      disableProgressiveLoading={true}
    />
  )
}
