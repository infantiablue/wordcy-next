import { NextResponse } from 'next/server'

export const revalidate = 300

function cacheHeaders(seconds = 120, smax = 600) {
  return {
    'Cache-Control': `public, max-age=${seconds}, s-maxage=${smax}, stale-while-revalidate=1200`,
  }
}

const GOOGLE_BOOKS_API_BASE = 'https://www.googleapis.com/books/v1'

export async function GET(request, { params }) {
  const { id } = await params

  if (!id) {
    return NextResponse.json({ error: 'Book ID parameter is required' }, { status: 400 })
  }

  try {
    let response
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY

    if (apiKey) {
      try {
        response = await fetch(`${GOOGLE_BOOKS_API_BASE}/volumes/${id}?key=${apiKey}`)
        
        if (!response.ok && response.status === 403) {
          response = await fetch(`${GOOGLE_BOOKS_API_BASE}/volumes/${id}`)
        }
      } catch (error) {
        response = await fetch(`${GOOGLE_BOOKS_API_BASE}/volumes/${id}`)
      }
    } else {
      response = await fetch(`${GOOGLE_BOOKS_API_BASE}/volumes/${id}`)
    }

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const data = await response.json()
    return NextResponse.json(data, { headers: cacheHeaders(300, 1200) })

  } catch (error) {
    console.error('Error fetching book by ID:', error)
    return NextResponse.json({ error: 'Failed to fetch book' }, { status: 500, headers: cacheHeaders(0, 0) })
  }
}
