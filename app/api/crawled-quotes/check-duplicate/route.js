import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { verifyAdminAccess } from '@/lib/admin'

export async function GET(request) {
  try {
    const { authorized } = await verifyAdminAccess(createClient)

    if (!authorized) {
      return NextResponse.json(
        { error: 'Unauthorized access' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const title = searchParams.get('title') || ''
    const author = searchParams.get('author') || ''
    const goodreadsId = searchParams.get('goodreadsId') || ''
    const isbn = searchParams.get('isbn') || ''

    // Need at least one search criteria
    if (!title && !author && !goodreadsId && !isbn) {
      return NextResponse.json({
        isDuplicate: false,
        quotesCount: 0,
        matchedBy: null
      })
    }

    const supabase = await createClient()

    // Check by Goodreads ID first (most reliable)
    if (goodreadsId) {
      const { data: goodreadsMatch, error: goodreadsError } = await supabase
        .from('crawled_quotes')
        .select('id', { count: 'exact' })
        .eq('goodreads_book_id', goodreadsId)
        .limit(1)

      if (!goodreadsError && goodreadsMatch && goodreadsMatch.length > 0) {
        // Get total count
        const { count } = await supabase
          .from('crawled_quotes')
          .select('*', { count: 'exact', head: true })
          .eq('goodreads_book_id', goodreadsId)

        return NextResponse.json({
          isDuplicate: true,
          quotesCount: count || 0,
          matchedBy: 'goodreads_id'
        })
      }
    }

    // Check by ISBN (second most reliable)
    if (isbn) {
      const { data: isbnMatch, error: isbnError } = await supabase
        .from('crawled_quotes')
        .select('id', { count: 'exact' })
        .eq('isbn', isbn)
        .limit(1)

      if (!isbnError && isbnMatch && isbnMatch.length > 0) {
        // Get total count
        const { count } = await supabase
          .from('crawled_quotes')
          .select('*', { count: 'exact', head: true })
          .eq('isbn', isbn)

        return NextResponse.json({
          isDuplicate: true,
          quotesCount: count || 0,
          matchedBy: 'isbn'
        })
      }
    }

    // Check by title + author (case-insensitive)
    if (title && author) {
      // Escape special characters for ILIKE pattern
      const escapedTitle = title.replace(/[%_\\]/g, '\\$&')
      const escapedAuthor = author.replace(/[%_\\]/g, '\\$&')

      const { data: titleAuthorMatch, error: titleAuthorError } = await supabase
        .from('crawled_quotes')
        .select('id', { count: 'exact' })
        .ilike('book_title', escapedTitle)
        .ilike('author', escapedAuthor)
        .limit(1)

      if (!titleAuthorError && titleAuthorMatch && titleAuthorMatch.length > 0) {
        // Get total count
        const { count } = await supabase
          .from('crawled_quotes')
          .select('*', { count: 'exact', head: true })
          .ilike('book_title', escapedTitle)
          .ilike('author', escapedAuthor)

        return NextResponse.json({
          isDuplicate: true,
          quotesCount: count || 0,
          matchedBy: 'title_author'
        })
      }
    }

    // No duplicates found
    return NextResponse.json({
      isDuplicate: false,
      quotesCount: 0,
      matchedBy: null
    })

  } catch (error) {
    console.error('Check duplicate API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
