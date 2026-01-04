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

    // First, try to find the book in the books table
    let bookId = null

    // Check by Google Books ID (which may contain Goodreads ID)
    if (goodreadsId) {
      const { data: bookByGoodreads } = await supabase
        .from('books')
        .select('id')
        .eq('google_books_id', goodreadsId)
        .maybeSingle()

      if (bookByGoodreads) {
        bookId = bookByGoodreads.id
      }
    }

    // Check by ISBN if no book found
    if (!bookId && isbn) {
      const { data: bookByIsbn } = await supabase
        .from('books')
        .select('id')
        .or(`isbn.eq.${isbn},isbn_13.eq.${isbn}`)
        .maybeSingle()

      if (bookByIsbn) {
        bookId = bookByIsbn.id
      }
    }

    // Check by title + author (case-insensitive)
    if (!bookId && title && author) {
      const escapedTitle = escapeSqlPattern(title)
      const escapedAuthor = escapeSqlPattern(author)

      const { data: bookByTitleAuthor } = await supabase
        .from('books')
        .select('id')
        .ilike('title', escapedTitle)
        .ilike('author', escapedAuthor)
        .maybeSingle()

      if (bookByTitleAuthor) {
        bookId = bookByTitleAuthor.id
      }
    }

    // If we found a book, check how many crawled quotes exist
    if (bookId) {
      const { count, error } = await supabase
        .from('quotes')
        .select('id', { count: 'exact', head: true })
        .eq('book_id', bookId)
        .eq('source', 'crawled')

      if (!error && count > 0) {
        return NextResponse.json({
          isDuplicate: true,
          quotesCount: count,
          matchedBy: goodreadsId ? 'goodreads_id' : isbn ? 'isbn' : 'title_author',
          bookId: bookId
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
