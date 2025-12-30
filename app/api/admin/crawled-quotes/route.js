import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { verifyAdminAccess } from '@/lib/admin'

async function verifyAdmin() {
  return verifyAdminAccess(createServerSupabase)
}

export async function GET(request) {
  try {
    const { authorized } = await verifyAdmin()
    if (!authorized) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin access required' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const sortBy = searchParams.get('sortBy') || 'created_at'

    const service = createServiceClient()

    let query = service
      .from('crawled_quotes')
      .select('*')
      .order('created_at', { ascending: false })

    if (search) {
      // Sanitize search input to prevent query syntax issues
      // Escape special characters used in ilike patterns
      const sanitizedSearch = search.replace(/[%_\\]/g, '\\$&')
      query = query.or(`book_title.ilike.%${sanitizedSearch}%,author.ilike.%${sanitizedSearch}%,content.ilike.%${sanitizedSearch}%`)
    }

    const { data: quotes, error } = await query

    if (error) {
      console.error('Error fetching crawled quotes:', error)
      return NextResponse.json(
        { error: 'Failed to fetch crawled quotes' },
        { status: 500 }
      )
    }

    // Group quotes by book
    const groupedByBook = {}
    for (const quote of quotes) {
      const key = `${quote.book_title}|${quote.author}`
      if (!groupedByBook[key]) {
        groupedByBook[key] = {
          book_title: quote.book_title,
          author: quote.author,
          book_cover_url: quote.book_cover_url,
          goodreads_book_id: quote.goodreads_book_id,
          isbn: quote.isbn,
          publication_year: quote.publication_year,
          quotes: [],
          quoteCount: 0
        }
      }
      groupedByBook[key].quotes.push(quote)
      groupedByBook[key].quoteCount++
      // Use the most recent cover URL if available
      if (quote.book_cover_url && !groupedByBook[key].book_cover_url) {
        groupedByBook[key].book_cover_url = quote.book_cover_url
      }
    }

    const books = Object.values(groupedByBook)

    // Sort books
    if (sortBy === 'quotes_desc') {
      books.sort((a, b) => b.quoteCount - a.quoteCount)
    } else if (sortBy === 'quotes_asc') {
      books.sort((a, b) => a.quoteCount - b.quoteCount)
    } else if (sortBy === 'title') {
      books.sort((a, b) => a.book_title.localeCompare(b.book_title))
    }
    // Default is already sorted by created_at from query

    return NextResponse.json({
      success: true,
      books,
      totalQuotes: quotes.length,
      totalBooks: books.length
    })

  } catch (error) {
    console.error('Unexpected error fetching crawled quotes:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(request) {
  try {
    const { authorized } = await verifyAdmin()
    if (!authorized) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin access required' },
        { status: 401 }
      )
    }

    const body = await request.json().catch(() => ({}))
    const { quoteId, updateData, bulkUpdate } = body

    const service = createServiceClient()

    // Bulk update - update all quotes for a book
    if (bulkUpdate) {
      const { bookTitle, author, newData } = bulkUpdate
      if (!bookTitle || !author || !newData) {
        return NextResponse.json(
          { error: 'bookTitle, author, and newData are required for bulk update' },
          { status: 400 }
        )
      }

      const { data, error } = await service
        .from('crawled_quotes')
        .update(newData)
        .eq('book_title', bookTitle)
        .eq('author', author)
        .select()

      if (error) {
        console.error('Error bulk updating quotes:', error)
        return NextResponse.json(
          { error: 'Failed to update quotes' },
          { status: 500 }
        )
      }

      return NextResponse.json({
        success: true,
        message: `Updated ${data.length} quotes`,
        updatedCount: data.length
      })
    }

    // Single quote update
    if (!quoteId || !updateData) {
      return NextResponse.json(
        { error: 'quoteId and updateData are required' },
        { status: 400 }
      )
    }

    const { data, error } = await service
      .from('crawled_quotes')
      .update(updateData)
      .eq('id', quoteId)
      .select()
      .single()

    if (error) {
      console.error('Error updating quote:', error)
      return NextResponse.json(
        { error: 'Failed to update quote' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Quote updated successfully',
      quote: data
    })

  } catch (error) {
    console.error('Unexpected error updating quote:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request) {
  try {
    const { authorized } = await verifyAdmin()
    if (!authorized) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin access required' },
        { status: 401 }
      )
    }

    const body = await request.json().catch(() => ({}))
    const { quoteId, bulkDelete } = body

    const service = createServiceClient()

    // Bulk delete - delete all quotes for a book
    if (bulkDelete) {
      const { bookTitle, author } = bulkDelete
      if (!bookTitle || !author) {
        return NextResponse.json(
          { error: 'bookTitle and author are required for bulk delete' },
          { status: 400 }
        )
      }

      // First count how many will be deleted
      const { count } = await service
        .from('crawled_quotes')
        .select('*', { count: 'exact', head: true })
        .eq('book_title', bookTitle)
        .eq('author', author)

      const { error } = await service
        .from('crawled_quotes')
        .delete()
        .eq('book_title', bookTitle)
        .eq('author', author)

      if (error) {
        console.error('Error bulk deleting quotes:', error)
        return NextResponse.json(
          { error: 'Failed to delete quotes' },
          { status: 500 }
        )
      }

      return NextResponse.json({
        success: true,
        message: `Deleted ${count} quotes for "${bookTitle}"`,
        deletedCount: count
      })
    }

    // Single quote delete
    if (!quoteId) {
      return NextResponse.json(
        { error: 'quoteId is required' },
        { status: 400 }
      )
    }

    const { data, error } = await service
      .from('crawled_quotes')
      .delete()
      .eq('id', quoteId)
      .select()
      .single()

    if (error) {
      console.error('Error deleting quote:', error)
      return NextResponse.json(
        { error: 'Failed to delete quote' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Quote deleted successfully',
      deletedQuote: data
    })

  } catch (error) {
    console.error('Unexpected error deleting quote:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
