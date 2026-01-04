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

    // Query crawled quotes from unified quotes table with book join
    let query = service
      .from('quotes')
      .select(`
        id,
        content,
        page_number,
        category,
        source_url,
        created_at,
        books!inner (
          id,
          title,
          author,
          cover_url,
          isbn,
          isbn_13,
          publication_year,
          google_books_id
        )
      `)
      .eq('source', 'crawled')
      .order('created_at', { ascending: false })

    // Note: Search on joined tables requires in-memory filtering
    const { data: quotes, error } = await query

    if (error) {
      console.error('Error fetching crawled quotes:', error)
      return NextResponse.json(
        { error: 'Failed to fetch crawled quotes' },
        { status: 500 }
      )
    }

    // Apply search filter in memory (PostgREST can't filter on joined tables)
    let filteredQuotes = quotes || []
    if (search) {
      const searchLower = search.toLowerCase()
      filteredQuotes = filteredQuotes.filter(q =>
        q.books?.title?.toLowerCase().includes(searchLower) ||
        q.books?.author?.toLowerCase().includes(searchLower) ||
        q.content?.toLowerCase().includes(searchLower)
      )
    }

    // Group quotes by book
    const groupedByBook = {}
    for (const quote of filteredQuotes) {
      const book = quote.books
      if (!book) continue

      const key = `${book.title}|${book.author}`
      if (!groupedByBook[key]) {
        groupedByBook[key] = {
          book_id: book.id,
          book_title: book.title,
          author: book.author,
          book_cover_url: book.cover_url,
          goodreads_book_id: book.google_books_id,
          isbn: book.isbn || book.isbn_13,
          publication_year: book.publication_year,
          quotes: [],
          quoteCount: 0
        }
      }
      groupedByBook[key].quotes.push({
        id: quote.id,
        content: quote.content,
        page_number: quote.page_number,
        category: quote.category,
        source_url: quote.source_url,
        created_at: quote.created_at
      })
      groupedByBook[key].quoteCount++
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
      totalQuotes: filteredQuotes.length,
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

    // Bulk update - update all quotes for a book (by book_id)
    if (bulkUpdate) {
      const { bookId, newData } = bulkUpdate
      if (!bookId || !newData) {
        return NextResponse.json(
          { error: 'bookId and newData are required for bulk update' },
          { status: 400 }
        )
      }

      // Only allow updating quote-level fields
      const allowedQuoteFields = ['category', 'page_number']
      const quoteUpdateData = {}
      for (const field of allowedQuoteFields) {
        if (newData[field] !== undefined) {
          quoteUpdateData[field] = newData[field]
        }
      }

      if (Object.keys(quoteUpdateData).length > 0) {
        const { data, error } = await service
          .from('quotes')
          .update(quoteUpdateData)
          .eq('book_id', bookId)
          .eq('source', 'crawled')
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

      // If updating book-level fields, update the book itself
      const allowedBookFields = ['cover_url', 'isbn', 'isbn_13', 'publication_year']
      const bookUpdateData = {}
      // Map old field names to new book field names
      if (newData.book_cover_url !== undefined) bookUpdateData.cover_url = newData.book_cover_url
      for (const field of allowedBookFields) {
        if (newData[field] !== undefined) {
          bookUpdateData[field] = newData[field]
        }
      }

      if (Object.keys(bookUpdateData).length > 0) {
        const { error: bookError } = await service
          .from('books')
          .update(bookUpdateData)
          .eq('id', bookId)

        if (bookError) {
          console.error('Error updating book:', bookError)
          return NextResponse.json(
            { error: 'Failed to update book' },
            { status: 500 }
          )
        }
      }

      return NextResponse.json({
        success: true,
        message: 'Updated successfully'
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
      .from('quotes')
      .update(updateData)
      .eq('id', quoteId)
      .eq('source', 'crawled')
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

    // Bulk delete - delete all crawled quotes for a book
    if (bulkDelete) {
      const { bookId, bookTitle } = bulkDelete
      if (!bookId) {
        return NextResponse.json(
          { error: 'bookId is required for bulk delete' },
          { status: 400 }
        )
      }

      // First count how many will be deleted
      const { count } = await service
        .from('quotes')
        .select('*', { count: 'exact', head: true })
        .eq('book_id', bookId)
        .eq('source', 'crawled')

      const { error } = await service
        .from('quotes')
        .delete()
        .eq('book_id', bookId)
        .eq('source', 'crawled')

      if (error) {
        console.error('Error bulk deleting quotes:', error)
        return NextResponse.json(
          { error: 'Failed to delete quotes' },
          { status: 500 }
        )
      }

      return NextResponse.json({
        success: true,
        message: `Deleted ${count} quotes for "${bookTitle || 'book'}"`,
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
      .from('quotes')
      .delete()
      .eq('id', quoteId)
      .eq('source', 'crawled')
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
