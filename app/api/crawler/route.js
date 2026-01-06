import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import GoodreadsScraper from '@/lib/goodreads-scraper'
import { verifyAdminAccess } from '@/lib/admin'

export async function POST(request) {
  try {
    const { authorized, user } = await verifyAdminAccess(createClient)

    if (!authorized) {
      return NextResponse.json(
        { error: 'Unauthorized access' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const {
      bookTitle,
      author,
      isbn,
      goodreadsLink,
      coverImageUrl,
      options = {}
    } = body

    // Validate required fields
    if (!bookTitle || !author || !goodreadsLink) {
      return NextResponse.json(
        { error: 'Missing required fields: bookTitle, author, and goodreadsLink are required' },
        { status: 400 }
      )
    }

    // Validate Goodreads URL format
    const scraper = new GoodreadsScraper()
    if (!scraper.isValidGoodreadsUrl(goodreadsLink)) {
      return NextResponse.json(
        { error: 'Invalid Goodreads URL format. Must be exactly: https://www.goodreads.com/work/quotes/[book-id]/[book-title]' },
        { status: 400 }
      )
    }

    // Use service client for admin operations
    const serviceSupabase = createServiceClient()

    // Create a new crawling session
    const { data: session, error: sessionError } = await serviceSupabase
      .from('crawling_sessions')
      .insert({
        category: 'general', // Default category since it's still required by DB
        status: 'pending',
        total_books: 1,
        book_title: bookTitle,
        created_by: user.id
      })
      .select()
      .single()

    if (sessionError) {
      console.error('Error creating crawling session:', sessionError)
      return NextResponse.json(
        { error: 'Failed to create crawling session' },
        { status: 500 }
      )
    }

    // Return the session ID for tracking
    return NextResponse.json({
      success: true,
      sessionId: session.id,
      message: 'Crawling session created successfully',
      data: {
        bookTitle,
        author,
        goodreadsLink,
        options
      }
    })

  } catch (error) {
    console.error('Crawler API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Get crawling sessions
export async function GET(request) {
  try {
    const { authorized } = await verifyAdminAccess(createClient)

    if (!authorized) {
      return NextResponse.json(
        { error: 'Unauthorized access' },
        { status: 401 }
      )
    }

    // Parse limit from query params (default: 10, max: 50)
    const { searchParams } = new URL(request.url)
    const requestedLimit = parseInt(searchParams.get('limit') || '10', 10)
    const limit = Math.min(Math.max(requestedLimit, 1), 50)

    const serviceSupabase = createServiceClient()

    // Get recent crawling sessions
    const { data: sessions, error } = await serviceSupabase
      .from('crawling_sessions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) {
      console.error('Error fetching crawling sessions:', error)
      return NextResponse.json(
        { error: 'Failed to fetch crawling sessions' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      sessions: sessions || []
    })

  } catch (error) {
    console.error('Crawler API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}