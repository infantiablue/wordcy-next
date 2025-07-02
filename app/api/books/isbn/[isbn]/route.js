import { NextResponse } from 'next/server'

const GOOGLE_BOOKS_API_BASE = 'https://www.googleapis.com/books/v1'

export async function GET(request, { params }) {
  const { isbn } = await params

  if (!isbn) {
    return NextResponse.json({ error: 'ISBN parameter is required' }, { status: 400 })
  }

  try {
    let response
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY

    if (apiKey) {
      try {
        response = await fetch(`${GOOGLE_BOOKS_API_BASE}/volumes?q=isbn:${isbn}&key=${apiKey}`)
        
        if (!response.ok && response.status === 403) {
          response = await fetch(`${GOOGLE_BOOKS_API_BASE}/volumes?q=isbn:${isbn}`)
        }
      } catch (error) {
        try {
          response = await fetch(`${GOOGLE_BOOKS_API_BASE}/volumes?q=isbn:${isbn}`)
        } catch (fallbackError) {
          throw fallbackError
        }
      }
    } else {
      response = await fetch(`${GOOGLE_BOOKS_API_BASE}/volumes?q=isbn:${isbn}`)
    }

    if (!response || !response.ok) {
      throw new Error(`HTTP error! status: ${response?.status || 'No response'}`)
    }

    const data = await response.json()
    return NextResponse.json(data)

  } catch (error) {
    console.error('Error fetching book by ISBN:', error)
    return NextResponse.json({ error: 'Failed to fetch book' }, { status: 500 })
  }
}