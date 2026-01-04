import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import GoodreadsScraper from '@/lib/goodreads-scraper'
import { verifyAdminAccess } from '@/lib/admin'

export async function POST(request) {
  try {
    const { authorized } = await verifyAdminAccess(createClient)

    if (!authorized) {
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
      // Step 1: Fetch the work/quotes page to get title, author, cover, and book/show link
      const response = await fetch(goodreadsLink, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
        }
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch Goodreads page: ${response.status}`)
      }

      const quotesPageHtml = await response.text()

      // Extract book metadata from work/quotes page (pass prefetched HTML to avoid duplicate fetch)
      const metadataResult = await scraper.scrapeBookMetadata(goodreadsLink, quotesPageHtml)

      if (!metadataResult.success) {
        throw new Error('Failed to scrape book metadata')
      }

      // Step 2: Find the book/show URL from the quotes page
      const bookShowUrl = scraper.extractBookShowUrl(quotesPageHtml)

      // Step 3: If we found a book/show URL, fetch additional details (ISBN, publication year, etc.)
      let bookDetails = {
        isbn13: null,
        isbn10: null,
        publicationYear: metadataResult.publicationYear || null,
        pageCount: metadataResult.pageCount || null,
        publisher: null
      }

      if (bookShowUrl) {
        if (process.env.NODE_ENV === 'development') {
          console.log('Found book/show URL:', bookShowUrl)
        }
        const detailsResult = await scraper.scrapeBookDetails(bookShowUrl)
        if (detailsResult.success) {
          bookDetails = {
            isbn13: detailsResult.isbn13 || null,
            isbn10: detailsResult.isbn10 || null,
            publicationYear: detailsResult.publicationYear || metadataResult.publicationYear || null,
            pageCount: detailsResult.pageCount || metadataResult.pageCount || null,
            publisher: detailsResult.publisher || null
          }
        }
      }

      // Build warnings array for missing data
      const warnings = []

      if (!bookShowUrl) {
        warnings.push({
          type: 'book_show_url_missing',
          message: 'Could not find book/show URL on the Goodreads page. ISBN extraction skipped.'
        })
      }

      if (bookShowUrl && !bookDetails.isbn13 && !bookDetails.isbn10) {
        warnings.push({
          type: 'isbn_missing_on_goodreads',
          message: 'Goodreads does not have ISBN data for this book. This is a Goodreads data limitation.',
          bookShowUrl: bookShowUrl
        })
      }

      // Return the combined metadata
      return NextResponse.json({
        success: true,
        metadata: {
          bookTitle: metadataResult.title || 'Unknown Title',
          author: metadataResult.author || 'Unknown Author',
          // Prefer ISBN-13, fall back to ISBN-10, then to any existing ISBN
          isbn: bookDetails.isbn13 || bookDetails.isbn10 || metadataResult.isbn || null,
          isbn13: bookDetails.isbn13 || null,
          isbn10: bookDetails.isbn10 || null,
          publicationYear: bookDetails.publicationYear || null,
          averageRating: metadataResult.averageRating || null,
          ratingsCount: metadataResult.ratingsCount || null,
          coverImageUrl: metadataResult.coverImageUrl || null,
          description: metadataResult.description || '',
          genres: metadataResult.genres || [],
          pageCount: bookDetails.pageCount || null,
          publisher: bookDetails.publisher || null,
          goodreadsBookId: scraper.extractBookId(goodreadsLink),
          bookShowUrl: bookShowUrl || null
        },
        warnings: warnings.length > 0 ? warnings : null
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