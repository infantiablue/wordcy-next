'use client'

import { UserBookPageQuotes } from '@/components/user-book-page-quotes'

/**
 * BookPageQuotes - Public/SEO book page quote display
 * Thin wrapper around UserBookPageQuotes with public view settings.
 * No edit/delete functionality - read-only display.
 */
export function BookPageQuotes({ quotes, book }) {
  return (
    <UserBookPageQuotes
      quotes={quotes}
      book={book}
      isPublicView={true}
    />
  )
}
