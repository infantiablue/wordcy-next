import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import GoodreadsScraper from '@/lib/goodreads-scraper'
import { verifyAdminAccess } from '@/lib/admin'
import ensureCoverInStorage from '@/lib/storage/covers'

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
    const { sessionId, goodreadsLink, bookData } = body

    if (!sessionId || !goodreadsLink || !bookData) {
      return NextResponse.json(
        { error: 'Missing required fields: sessionId, goodreadsLink, and bookData are required' },
        { status: 400 }
      )
    }

    const serviceSupabase = createServiceClient()

    // Update session status to running
    await serviceSupabase
      .from('crawling_sessions')
      .update({ 
        status: 'running',
        started_at: new Date().toISOString()
      })
      .eq('id', sessionId)

    try {
      // Initialize the Goodreads scraper
      const scraper = new GoodreadsScraper()

      // Validate the Goodreads URL
      if (!scraper.isValidGoodreadsUrl(goodreadsLink)) {
        throw new Error('Invalid Goodreads URL format')
      }

      const goodreadsBookId = scraper.extractBookId(goodreadsLink)

      // Scrape quotes from Goodreads with configurable options
      const minLikes = bookData.options?.minLikes ?? 10
      const maxQuotes = bookData.options?.maxQuotes ?? 20

      const scrapingResult = await scraper.scrapeQuotes(goodreadsLink, {
        minLikes,
        maxQuotes,
        maxPages: 10,
        includePageNumbers: bookData.options?.includePageNumbers || false
      })

      if (!scrapingResult.success) {
        throw new Error('Failed to scrape quotes from Goodreads')
      }

      const quotes = scrapingResult.quotes
      let savedQuotesCount = 0
      const errors = []

      // Optionally scrape additional book metadata
      let bookMetadata = null
      if (bookData.options?.downloadCover) {
        try {
          bookMetadata = await scraper.scrapeBookMetadata(goodreadsLink)
        } catch (metadataError) {
          console.warn('Failed to scrape book metadata:', metadataError.message)
        }
      }

      // Upload cover to Supabase Storage if downloadCover is enabled
      let storedCoverUrl = null
      const coverSourceUrl = bookData.coverImageUrl || bookMetadata?.coverImageUrl

      if (bookData.options?.downloadCover && coverSourceUrl) {
        try {
          const stored = await ensureCoverInStorage(serviceSupabase, {
            isbn: bookData.isbn13 || bookData.isbn || bookMetadata?.isbn,
            externalId: goodreadsBookId,
            title: bookData.bookTitle,
            author: bookData.author,
            sourceUrl: coverSourceUrl
          })
          storedCoverUrl = stored.publicUrl
        } catch (coverError) {
          console.warn('Failed to upload cover to storage:', coverError.message)
        }
      }

      // First, create or find the book in the books table
      let bookId = null
      const { data: existingBook } = await serviceSupabase
        .from('books')
        .select('id')
        .eq('title', bookData.bookTitle)
        .eq('author', bookData.author)
        .maybeSingle()

      if (existingBook) {
        bookId = existingBook.id
      } else {
        // Create new book
        const { data: newBook, error: bookError } = await serviceSupabase
          .from('books')
          .insert({
            title: bookData.bookTitle,
            author: bookData.author,
            cover_url: storedCoverUrl || bookData.coverImageUrl || bookMetadata?.coverImageUrl || null,
            thumbnail_url: storedCoverUrl || bookData.coverImageUrl || bookMetadata?.coverImageUrl || null,
            isbn: bookData.isbn || null,
            isbn_13: bookData.isbn13 || null,
            publication_year: bookData.publicationYear || bookMetadata?.publicationYear || null
          })
          .select('id')
          .single()

        if (bookError) {
          throw new Error(`Failed to create book: ${bookError.message}`)
        }
        bookId = newBook.id
      }

      // Save each quote to the unified quotes table
      for (const quote of quotes) {
        try {
          // Check for duplicate content
          const { data: existingQuote } = await serviceSupabase
            .from('quotes')
            .select('id')
            .eq('book_id', bookId)
            .eq('content', quote.content)
            .maybeSingle()

          if (existingQuote) {
            // Skip duplicate
            continue
          }

          const { error: insertError } = await serviceSupabase
            .from('quotes')
            .insert({
              content: quote.content,
              book_id: bookId,
              category: 'general',
              source: 'crawled',
              source_url: goodreadsLink,
              page_number: quote.page_number || null
            })

          if (insertError) {
            console.error('Error inserting quote:', insertError)
            errors.push(`Failed to save quote: "${quote.content.substring(0, 50)}..."`)
          } else {
            savedQuotesCount++
          }
        } catch (quoteError) {
          console.error('Error processing quote:', quoteError)
          errors.push(`Failed to process quote: "${quote.content.substring(0, 50)}..."`)
        }
      }

      // Update session with results
      await serviceSupabase
        .from('crawling_sessions')
        .update({
          status: 'completed',
          total_quotes_found: quotes.length,
          total_quotes_saved: savedQuotesCount,
          completed_at: new Date().toISOString(),
          error_message: errors.length > 0 ? errors.join('; ') : null
        })
        .eq('id', sessionId)

      return NextResponse.json({
        success: true,
        message: 'Scraping completed successfully',
        results: {
          quotesFound: quotes.length,
          quotesSaved: savedQuotesCount,
          errors: errors,
          bookMetadata: bookMetadata
        }
      })

    } catch (scrapingError) {
      console.error('Scraping error:', scrapingError)

      // Update session status to failed
      await serviceSupabase
        .from('crawling_sessions')
        .update({
          status: 'failed',
          error_message: scrapingError.message,
          completed_at: new Date().toISOString()
        })
        .eq('id', sessionId)

      return NextResponse.json(
        { error: `Scraping failed: ${scrapingError.message}` },
        { status: 500 }
      )
    }

  } catch (error) {
    console.error('Scraper API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}