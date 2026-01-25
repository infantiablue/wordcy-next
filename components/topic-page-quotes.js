'use client'

import { useAuth } from '@/components/auth-provider'
import { useFetchUserLikes } from '@/hooks/useFetchUserLikes'
import { OptimizedMasonry } from '@/components/optimized-masonry'

// Default font size class for topic page quotes
const getQuoteFontSizeClass = () => 'text-base'

/**
 * TopicPageQuotes - Public/SEO topic page quote display
 * Wrapper around OptimizedMasonry with public view settings.
 * Shows book headers and info since quotes come from multiple books.
 */
export function TopicPageQuotes({ quotes, topic }) {
  const { user, supabase } = useAuth()
  const { userLikedQuoteIds } = useFetchUserLikes(user, supabase)

  return (
    <OptimizedMasonry
      quotes={quotes}
      loading={false}
      getQuoteFontSizeClass={getQuoteFontSizeClass}
      isPublicView={true}
      userLikedQuoteIds={userLikedQuoteIds}
      showBookHeader={true}
      showBookInfo={true}
      enableAuthorBookLinks={true}
      disableProgressiveLoading={true}
    />
  )
}
