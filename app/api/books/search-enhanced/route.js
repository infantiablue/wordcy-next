import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const GOOGLE_BOOKS_API_BASE = 'https://www.googleapis.com/books/v1'

// Convert HTTP URLs to HTTPS for better security and compatibility
function convertToHttps(url) {
  if (!url) return null
  return url.replace(/^http:\/\//, 'https://')
}

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get('q')
  const maxResults = parseInt(searchParams.get('maxResults') || '10')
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

    // 1. Priority 1: User's saved books (if userId provided)
    if (userId) {
      const { data: userBooks, error: userBooksError } = await supabase
        .from('books')
        .select('*')
        .or(`title.ilike.%${searchQuery}%,author.ilike.%${searchQuery}%`)
        .limit(maxResults)

      if (!userBooksError && userBooks) {
        userBooks.forEach(book => {
          results.push({
            value: `user-book-${book.id}`,
            label: `${book.title} by ${book.author}`,
            book: {
              id: book.id,
              googleBooksId: book.google_books_id || `user-book-${book.id}`,
              title: book.title,
              author: book.author,
              isbn: book.isbn,
              coverUrl: convertToHttps(book.cover_url),
              thumbnailUrl: convertToHttps(book.thumbnail_url),
              source: 'user_collection'
            }
          })
        })
      }
    }

    // 2. Priority 2: Books from crawled quotes (Explore section)
    if (results.length < maxResults) {
      const remainingSlots = maxResults - results.length
      
      const { data: crawledBooks, error: crawledError } = await supabase
        .from('crawled_quotes')
        .select('book_title, author, book_cover_url, isbn, goodreads_book_id')
        .or(`book_title.ilike.%${searchQuery}%,author.ilike.%${searchQuery}%`)
        .limit(remainingSlots * 2) // Get more to account for duplicates

      if (!crawledError && crawledBooks) {
        // Remove duplicates by book title + author combination
        const uniqueCrawledBooks = new Map()
        crawledBooks.forEach(book => {
          const key = `${book.book_title.toLowerCase()}-${book.author.toLowerCase()}`
          if (!uniqueCrawledBooks.has(key)) {
            uniqueCrawledBooks.set(key, book)
          }
        })

        // Convert to results format and limit
        Array.from(uniqueCrawledBooks.values())
          .slice(0, remainingSlots)
          .forEach(book => {
            results.push({
              value: `crawled-book-${book.goodreads_book_id || book.book_title.replace(/\s+/g, '-').toLowerCase()}`,
              label: `${book.book_title} by ${book.author}`,
              book: {
                googleBooksId: book.goodreads_book_id || `crawled-${book.book_title.replace(/\s+/g, '-').toLowerCase()}`,
                title: book.book_title,
                author: book.author,
                isbn: book.isbn,
                coverUrl: convertToHttps(book.book_cover_url),
                thumbnailUrl: convertToHttps(book.book_cover_url),
                source: 'explore_collection'
              }
            })
          })
      }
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
            
            // Extract ISBN
            let isbn = null
            if (volumeInfo.industryIdentifiers) {
              const isbn13 = volumeInfo.industryIdentifiers.find(id => id.type === 'ISBN_13')
              const isbn10 = volumeInfo.industryIdentifiers.find(id => id.type === 'ISBN_10')
              isbn = isbn13?.identifier || isbn10?.identifier
            }

            results.push({
              value: `google-book-${item.id}`,
              label: `${volumeInfo.title || 'Unknown Title'} by ${volumeInfo.authors ? volumeInfo.authors.join(', ') : 'Unknown Author'}`,
              book: {
                googleBooksId: item.id,
                title: volumeInfo.title || 'Unknown Title',
                author: volumeInfo.authors ? volumeInfo.authors.join(', ') : 'Unknown Author',
                isbn: isbn,
                description: volumeInfo.description,
                pageCount: volumeInfo.pageCount,
                publishedDate: volumeInfo.publishedDate,
                publisher: volumeInfo.publisher,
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
      metadata: {
        query: query,
        totalResults: results.length,
        sources: {
          userBooks: results.filter(r => r.book.source === 'user_collection').length,
          crawledBooks: results.filter(r => r.book.source === 'explore_collection').length,
          googleBooks: results.filter(r => r.book.source === 'google_books').length,
          fallback: results.filter(r => r.book.source === 'fallback').length
        }
      }
    })

  } catch (error) {
    console.error('Error in enhanced book search:', error)
    return NextResponse.json({ error: 'Search failed' }, { status: 500 })
  }
}