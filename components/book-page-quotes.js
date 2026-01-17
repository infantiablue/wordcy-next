'use client'

import { useAuth } from '@/components/auth-provider'
import { useFetchUserLikes } from '@/hooks/useFetchUserLikes'
import { OptimizedMasonry } from '@/components/optimized-masonry'

// Default font size class for book page quotes
const getQuoteFontSizeClass = () => 'text-base'

export function BookPageQuotes({ quotes, book }) {
  const { user, supabase } = useAuth()
  const { userLikedQuoteIds } = useFetchUserLikes(user, supabase)

  // Transform quotes to match OptimizedMasonry expected format
  const formattedQuotes = quotes.map((quote) => ({
    ...quote,
    books: {
      title: book.title,
      author: book.author,
      thumbnail_url: book.thumbnail_url || book.cover_url
    }
  }))

  return (
    <OptimizedMasonry
      quotes={formattedQuotes}
      loading={false}
      getQuoteFontSizeClass={getQuoteFontSizeClass}
      isPublicView={true}
      userLikedQuoteIds={userLikedQuoteIds}
      showBookHeader={false}
      showBookInfo={false}
      disableProgressiveLoading={true}
    />
  )
}
