import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import GoodreadsScraper, { INVALID_URL_ERROR_MESSAGE } from '@/lib/goodreads-scraper'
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
        { error: INVALID_URL_ERROR_MESSAGE },
        { status: 400 }
      )
    }

    const urlType = scraper.getUrlType(goodreadsLink)

    try {
      // Fetch the provided URL
      const response = await fetch(goodreadsLink, {
        headers: scraper.getFetchHeaders()
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch Goodreads page: ${response.status}`)
      }

      const pageHtml = await response.text()

      let metadataResult
      let bookDetails = {
        isbn13: null,
        isbn10: null,
        publicationYear: null,
        pageCount: null,
        publisher: null,
        asin: null
      }
      let bookShowUrl = null
      let workQuotesUrl = null
      let totalQuotesCount = null

      if (urlType === 'book_show') {
        // For book/show URLs: extract metadata directly, then find work/quotes URL
        if (process.env.NODE_ENV === 'development') {
          console.log('[Metadata] Processing book/show URL')
        }

        // Extract edition-specific details from JSON-LD (ISBN, page count, cover, etc.)
        const jsonLdDetails = scraper.parseBookDetailsFromJsonLD(pageHtml)
        bookDetails = {
          isbn13: jsonLdDetails.isbn13 || null,
          isbn10: jsonLdDetails.isbn10 || null,
          publicationYear: jsonLdDetails.publicationYear || null,
          pageCount: jsonLdDetails.pageCount || null,
          publisher: jsonLdDetails.publisher || null,
          asin: jsonLdDetails.asin || null
        }

        // Scrape basic metadata (title, author, cover) from book/show page
        metadataResult = await scraper.scrapeBookMetadata(goodreadsLink, pageHtml)

        // Use JSON-LD cover as primary source (more reliable for book/show pages)
        if (jsonLdDetails.coverImageUrl) {
          metadataResult.coverImageUrl = jsonLdDetails.coverImageUrl
        }

        // Find the work/quotes URL for later quote scraping
        workQuotesUrl = scraper.extractWorkQuotesUrl(pageHtml)
        bookShowUrl = goodreadsLink

        // Extract total quotes count from book/show page
        totalQuotesCount = scraper.extractTotalQuotesCount(pageHtml)

      } else {
        // For work/quotes URLs: use existing flow
        if (process.env.NODE_ENV === 'development') {
          console.log('[Metadata] Processing work/quotes URL')
        }

        // Extract book metadata from work/quotes page
        metadataResult = await scraper.scrapeBookMetadata(goodreadsLink, pageHtml)

        // Find the book/show URL from the quotes page
        bookShowUrl = scraper.extractBookShowUrl(pageHtml)
        workQuotesUrl = goodreadsLink

        // If we found a book/show URL, fetch additional details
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
              publisher: detailsResult.publisher || null,
              asin: detailsResult.asin || null
            }
          }
        }
      }

      if (!metadataResult?.success) {
        throw new Error('Failed to scrape book metadata')
      }

      // Build warnings array for missing data
      const warnings = []

      if (urlType === 'book_show' && !workQuotesUrl) {
        warnings.push({
          type: 'work_quotes_url_missing',
          message: 'Could not find quotes page for this book. Quote scraping may fail.'
        })
      }

      if (urlType === 'work_quotes' && !bookShowUrl) {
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

      // Determine the goodreadsBookId (work ID for quote scraping)
      let goodreadsBookId = null
      if (urlType === 'work_quotes') {
        goodreadsBookId = scraper.extractBookId(goodreadsLink)
      } else if (workQuotesUrl) {
        goodreadsBookId = scraper.extractBookId(workQuotesUrl)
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
          publicationYear: bookDetails.publicationYear || metadataResult.publicationYear || null,
          averageRating: metadataResult.averageRating || null,
          ratingsCount: metadataResult.ratingsCount || null,
          coverImageUrl: metadataResult.coverImageUrl || null,
          description: metadataResult.description || '',
          genres: metadataResult.genres || [],
          pageCount: bookDetails.pageCount || metadataResult.pageCount || null,
          publisher: bookDetails.publisher || null,
          asin: bookDetails.asin || null,
          goodreadsBookId: goodreadsBookId,
          bookShowUrl: bookShowUrl || null,
          workQuotesUrl: workQuotesUrl || null,  // Include for scrape step
          totalQuotesCount: totalQuotesCount  // Total quotes available on Goodreads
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
