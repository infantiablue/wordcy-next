import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { convertToHttps, extractISBN, extractPublicationYear } from '@/lib/google-books'

const GOOGLE_BOOKS_API_BASE = 'https://www.googleapis.com/books/v1'

/**
 * Escape special characters for Postgres ilike patterns
 * Escapes: % _ \
 * Preserves: ' " (quotes are handled by Supabase parameterization)
 */
function sanitizeIlikePattern(input) {
  return input.replace(/[%_\\]/g, '\\$&')
}

/**
 * Build metadata object for search results
 * Calculates result counts by source type
 */
function buildMetadata(query, results) {
  return {
    query: query,
    totalResults: results.length,
    sources: {
      userBooks: results.filter(r => r.book.source === 'user_collection').length,
      crawledBooks: results.filter(r => r.book.source === 'explore_collection').length,
      googleBooks: results.filter(r => r.book.source === 'google_books').length,
      fallback: results.filter(r => r.book.source === 'fallback').length
    }
  }
}

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  // Trim whitespace to prevent trailing/leading spaces from breaking search patterns
  const query = searchParams.get('q')?.trim() ?? ''
  // Validate maxResults: default 10, maximum 40 (Google Books API limit)
  const maxResults = Math.min(Math.max(parseInt(searchParams.get('maxResults') || '10'), 1), 40)
  const userId = searchParams.get('userId')

  if (!query) {
    return NextResponse.json({ error: 'Query parameter is required' }, { status: 400 })
  }

  // Initialize Supabase client
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )

  try {
    const results = []
    const searchQuery = query.toLowerCase()
    const sanitizedQuery = sanitizeIlikePattern(searchQuery)

    // 1. Priority 1: Books in user's collection (own quotes OR saved quotes)
    const userBookIds = new Set()
    if (userId) {
      // Get book IDs from user's own quotes
      const { data: userQuotes } = await supabase
        .from('quotes')
        .select('book_id')
        .eq('user_id', userId)

      // Get book IDs from user's saved quotes (via user_saves table)
      const { data: userSaves } = await supabase
        .from('user_saves')
        .select('quotes!inner(book_id)')
        .eq('user_id', userId)

      // Combine both sources
      const ownQuoteBookIds = (userQuotes || []).map(q => q.book_id)
      const savedQuoteBookIds = (userSaves || []).map(s => s.quotes?.book_id).filter(Boolean)
      const allUserBookIds = [...new Set([...ownQuoteBookIds, ...savedQuoteBookIds])]

      if (allUserBookIds.length > 0) {
        // Get book details for those books that match the search
        const { data: userBooks, error: userBooksError } = await supabase
          .from('books')
          .select('id, title, author, isbn, isbn_13, publication_year, page_count, publisher, cover_url, thumbnail_url, google_books_id')
          .or(`title.ilike.%${sanitizedQuery}%,author.ilike.%${sanitizedQuery}%`)
          .in('id', allUserBookIds)
          .limit(maxResults)

        if (!userBooksError && userBooks) {
          userBooks.forEach(book => {
            userBookIds.add(book.id)
            results.push({
              value: `user-book-${book.id}`,
              label: `${book.title} by ${book.author}`,
              book: {
                id: book.id,
                googleBooksId: book.google_books_id || `user-book-${book.id}`,
                title: book.title,
                author: book.author,
                isbn: book.isbn,
                isbn13: book.isbn_13,
                publicationYear: book.publication_year,
                pageCount: book.page_count,
                publisher: book.publisher,
                coverUrl: convertToHttps(book.cover_url),
                thumbnailUrl: convertToHttps(book.thumbnail_url),
                source: 'user_collection'
              }
            })
          })
        }
      }
    }

    // Early return if we already have enough results from user collection
    if (results.length >= maxResults) {
      return NextResponse.json({
        results: results.slice(0, maxResults),
        metadata: buildMetadata(query, results)
      })
    }

    // 2. Priority 2: Books from explore collection (books with crawled quotes)
    if (results.length < maxResults) {
      const remainingSlots = maxResults - results.length

      // Get distinct book IDs that have crawled quotes (limited to avoid memory issues)
      // Only fetch enough to fill remaining slots plus buffer for filtering
      const { data: crawledQuotes } = await supabase
        .from('quotes')
        .select('book_id')
        .eq('source', 'crawled')
        .limit(500) // Reasonable limit to prevent unbounded query

      const crawledBookIds = [...new Set((crawledQuotes || []).map(q => q.book_id))]

      if (crawledBookIds.length > 0) {
        // Get books that have crawled quotes and match the search
        const { data: exploreBooks, error: exploreError } = await supabase
          .from('books')
          .select('id, title, author, cover_url, thumbnail_url, isbn, isbn_13, publication_year, google_books_id')
          .or(`title.ilike.%${sanitizedQuery}%,author.ilike.%${sanitizedQuery}%`)
          .in('id', crawledBookIds)
          .limit(remainingSlots + userBookIds.size) // Get extra to account for filtering

        if (!exploreError && exploreBooks) {
          exploreBooks.forEach(book => {
            // Skip if already in user's collection
            if (!userBookIds.has(book.id) && results.length < maxResults) {
              results.push({
                value: `explore-book-${book.id}`,
                label: `${book.title} by ${book.author}`,
                book: {
                  id: book.id,
                  googleBooksId: book.google_books_id || `explore-${book.id}`,
                  title: book.title,
                  author: book.author,
                  isbn: book.isbn,
                  isbn13: book.isbn_13,
                  publicationYear: book.publication_year,
                  coverUrl: convertToHttps(book.cover_url),
                  thumbnailUrl: convertToHttps(book.thumbnail_url),
                  source: 'explore_collection'
                }
              })
            }
          })
        }
      }
    }

    // Early return if we already have enough results after explore collection
    if (results.length >= maxResults) {
      return NextResponse.json({
        results: results.slice(0, maxResults),
        metadata: buildMetadata(query, results)
      })
    }

    // 3. Priority 3: Google Books API (if still need more results)
    if (results.length < maxResults) {
      const remainingSlots = maxResults - results.length
      
      try {
        const apiKey = process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY
        let googleResponse

        if (apiKey) {
          googleResponse = await fetch(
            `${GOOGLE_BOOKS_API_BASE}/volumes?q=${encodeURIComponent(query)}&maxResults=${remainingSlots}&key=${apiKey}`
          )
          
          if (!googleResponse.ok && googleResponse.status === 403) {
            googleResponse = await fetch(
              `${GOOGLE_BOOKS_API_BASE}/volumes?q=${encodeURIComponent(query)}&maxResults=${Math.min(remainingSlots, 10)}`
            )
          }
        } else {
          googleResponse = await fetch(
            `${GOOGLE_BOOKS_API_BASE}/volumes?q=${encodeURIComponent(query)}&maxResults=${Math.min(remainingSlots, 10)}`
          )
        }

        if (googleResponse.ok) {
          const googleData = await googleResponse.json()
          const googleBooks = googleData.items || []

          googleBooks.forEach(item => {
            const volumeInfo = item.volumeInfo || {}
            const imageLinks = volumeInfo.imageLinks || {}

            // Use shared utility functions
            const { isbn, isbn13 } = extractISBN(volumeInfo.industryIdentifiers)
            const publicationYear = extractPublicationYear(volumeInfo.publishedDate)

            results.push({
              value: `google-book-${item.id}`,
              label: `${volumeInfo.title || 'Unknown Title'} by ${volumeInfo.authors ? volumeInfo.authors.join(', ') : 'Unknown Author'}`,
              book: {
                googleBooksId: item.id,
                title: volumeInfo.title || 'Unknown Title',
                author: volumeInfo.authors ? volumeInfo.authors.join(', ') : 'Unknown Author',
                isbn,
                isbn13,
                publicationYear,
                pageCount: volumeInfo.pageCount,
                publisher: volumeInfo.publisher,
                description: volumeInfo.description,
                publishedDate: volumeInfo.publishedDate,
                coverUrl: convertToHttps(imageLinks.large || imageLinks.medium || imageLinks.small),
                thumbnailUrl: convertToHttps(imageLinks.thumbnail || imageLinks.smallThumbnail),
                categories: volumeInfo.categories || [],
                language: volumeInfo.language,
                previewLink: volumeInfo.previewLink,
                source: 'google_books'
              }
            })
          })
        }
      } catch (googleError) {
        console.warn('Google Books API error:', googleError)
        // Continue without Google Books results
      }
    }

    // Add fallback mock data if no results found
    if (results.length === 0) {
      results.push({
        value: 'mock-fallback',
        label: `No books found for "${query}" - Add manually`,
        book: {
          googleBooksId: 'mock-fallback',
          title: query,
          author: 'Unknown Author',
          isbn: null,
          coverUrl: null,
          thumbnailUrl: null,
          source: 'fallback'
        }
      })
    }

    return NextResponse.json({
      results: results.slice(0, maxResults),
      metadata: buildMetadata(query, results)
    })

  } catch (error) {
    console.error('Error in enhanced book search:', error)
    return NextResponse.json({ error: 'Search failed' }, { status: 500 })
  }
}