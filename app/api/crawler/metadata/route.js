import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import GoodreadsScraper from '@/lib/goodreads-scraper'

const ADMIN_EMAIL = 'dangtruong@gmail.com'

export async function POST(request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user || user.email !== ADMIN_EMAIL) {
      return NextResponse.json(
        { error: 'Unauthorized access' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { goodreadsLink } = body

    if (!goodreadsLink) {
      return NextResponse.json(
        { error: 'Goodreads URL is required' },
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

    try {
      // Extract book metadata from Goodreads
      const metadataResult = await scraper.scrapeBookMetadata(goodreadsLink)
      
      if (!metadataResult.success) {
        throw new Error('Failed to scrape book metadata')
      }

      // Return the extracted metadata
      return NextResponse.json({
        success: true,
        metadata: {
          bookTitle: metadataResult.title || 'Unknown Title',
          author: metadataResult.author || 'Unknown Author',
          isbn: metadataResult.isbn || null,
          publicationYear: metadataResult.publicationYear || null,
          averageRating: metadataResult.averageRating || null,
          ratingsCount: metadataResult.ratingsCount || null,
          coverImageUrl: metadataResult.coverImageUrl || null,
          description: metadataResult.description || '',
          genres: metadataResult.genres || [],
          pageCount: metadataResult.pageCount || null,
          goodreadsBookId: scraper.extractBookId(goodreadsLink)
        }
      })

    } catch (metadataError) {
      console.error('Metadata scraping error:', metadataError)
      return NextResponse.json(
        { error: `Failed to extract book metadata: ${metadataError.message}` },
        { status: 500 }
      )
    }

  } catch (error) {
    console.error('Metadata API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}