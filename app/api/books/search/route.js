import { NextResponse } from 'next/server'

export const revalidate = 60

function cacheHeaders(seconds = 60, smax = 300) {
  return {
    'Cache-Control': `public, max-age=${seconds}, s-maxage=${smax}, stale-while-revalidate=600`,
  }
}

const GOOGLE_BOOKS_API_BASE = 'https://www.googleapis.com/books/v1'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get('q')
  const maxResults = searchParams.get('maxResults') || '10'

  if (!query) {
    return NextResponse.json({ error: 'Query parameter is required' }, { status: 400 })
  }

  try {
    // Try with API key first
    let response
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY

    if (apiKey) {
      try {
        response = await fetch(`${GOOGLE_BOOKS_API_BASE}/volumes?q=${encodeURIComponent(query)}&maxResults=${maxResults}&key=${apiKey}`)
        
        if (!response.ok && response.status === 403) {
          // API key failed, try without
          console.warn('API key failed, trying without key...')
          response = await fetch(`${GOOGLE_BOOKS_API_BASE}/volumes?q=${encodeURIComponent(query)}&maxResults=${Math.min(maxResults, 10)}`)
        }
      } catch (error) {
        // Fallback to no API key
        try {
          response = await fetch(`${GOOGLE_BOOKS_API_BASE}/volumes?q=${encodeURIComponent(query)}&maxResults=${Math.min(maxResults, 10)}`)
        } catch (fallbackError) {
          // If even fallback fails, throw to trigger catch block
          throw fallbackError
        }
      }
    } else {
      // No API key
      response = await fetch(`${GOOGLE_BOOKS_API_BASE}/volumes?q=${encodeURIComponent(query)}&maxResults=${Math.min(maxResults, 10)}`)
    }

    if (!response || !response.ok) {
      throw new Error(`HTTP error! status: ${response?.status || 'No response'}`)
    }

    const data = await response.json()
    return NextResponse.json(data, { headers: cacheHeaders(60, 300) })

  } catch (error) {
    console.error('Error fetching from Google Books API:', error)
    
    // Return mock data as fallback
    const mockData = {
      kind: "books#volumes",
      totalItems: 3,
      items: [
        {
          kind: "books#volume",
          id: "mock-1",
          volumeInfo: {
            title: "The Great Gatsby",
            authors: ["F. Scott Fitzgerald"],
            publishedDate: "1925",
            description: "A classic American novel",
            industryIdentifiers: [
              {
                type: "ISBN_13",
                identifier: "9780743273565"
              }
            ],
            pageCount: 180,
            categories: ["Fiction"],
            imageLinks: {
              thumbnail: null
            },
            language: "en"
          }
        },
        {
          kind: "books#volume",
          id: "mock-2",
          volumeInfo: {
            title: "To Kill a Mockingbird",
            authors: ["Harper Lee"],
            publishedDate: "1960",
            description: "A gripping tale of racial injustice",
            industryIdentifiers: [
              {
                type: "ISBN_13",
                identifier: "9780060935467"
              }
            ],
            pageCount: 281,
            categories: ["Fiction"],
            imageLinks: {
              thumbnail: null
            },
            language: "en"
          }
        },
        {
          kind: "books#volume",
          id: "mock-3",
          volumeInfo: {
            title: "1984",
            authors: ["George Orwell"],
            publishedDate: "1949",
            description: "A dystopian social science fiction novel",
            industryIdentifiers: [
              {
                type: "ISBN_13",
                identifier: "9780451524935"
              }
            ],
            pageCount: 328,
            categories: ["Fiction"],
            imageLinks: {
              thumbnail: null
            },
            language: "en"
          }
        }
      ]
    }

    return NextResponse.json(mockData, { headers: cacheHeaders(30, 60) })
  }
}
