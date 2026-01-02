import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { verifyAdminAccess } from '@/lib/admin'
import { escapeSqlPattern } from '@/lib/utils'

export async function GET(request) {
  try {
    const { authorized, supabase } = await verifyAdminAccess(createClient)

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

    // Check by Goodreads ID first (most reliable)
    // Using single query with count option to get both existence check and count
    if (goodreadsId) {
      const { count, error: goodreadsError } = await supabase
        .from('crawled_quotes')
        .select('id', { count: 'exact', head: true })
        .eq('goodreads_book_id', goodreadsId)

      if (!goodreadsError && count > 0) {
        return NextResponse.json({
          isDuplicate: true,
          quotesCount: count,
          matchedBy: 'goodreads_id'
        })
      }
    }

    // Check by ISBN (second most reliable)
    if (isbn) {
      const { count, error: isbnError } = await supabase
        .from('crawled_quotes')
        .select('id', { count: 'exact', head: true })
        .eq('isbn', isbn)

      if (!isbnError && count > 0) {
        return NextResponse.json({
          isDuplicate: true,
          quotesCount: count,
          matchedBy: 'isbn'
        })
      }
    }

    // Check by title + author (case-insensitive)
    if (title && author) {
      const escapedTitle = escapeSqlPattern(title)
      const escapedAuthor = escapeSqlPattern(author)

      const { count, error: titleAuthorError } = await supabase
        .from('crawled_quotes')
        .select('id', { count: 'exact', head: true })
        .ilike('book_title', escapedTitle)
        .ilike('author', escapedAuthor)

      if (!titleAuthorError && count > 0) {
        return NextResponse.json({
          isDuplicate: true,
          quotesCount: count,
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
