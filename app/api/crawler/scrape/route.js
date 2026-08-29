import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import GoodreadsScraper, { INVALID_URL_ERROR_MESSAGE } from '@/lib/goodreads-scraper'
import { verifyAdminAccess } from '@/lib/admin'
import ensureCoverInStorage from '@/lib/storage/covers'
import { findBestMatch } from '@/lib/book-similarity'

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
    const { sessionId, goodreadsLink, bookData, workQuotesUrl } = body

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
        throw new Error(INVALID_URL_ERROR_MESSAGE)
      }

      // Use workQuotesUrl if provided (from metadata API), otherwise use goodreadsLink
      // This avoids redundant fetch when metadata API already discovered the work/quotes URL
      const quotesUrl = workQuotesUrl || goodreadsLink

      // Extract book ID for later use (from work/quotes URL if available)
      const goodreadsBookId = workQuotesUrl
        ? scraper.extractBookId(workQuotesUrl)
        : scraper.extractBookId(goodreadsLink) || scraper.extractBookShowId(goodreadsLink)

      if (process.env.NODE_ENV === 'development') {
        console.log(`[Scrape] Using quotes URL: ${quotesUrl}`)
      }

      // Scrape quotes from Goodreads with configurable options
      // scrapeQuotes() handles book/show URL conversion internally if needed
      const minLikes = bookData.options?.minLikes ?? 10
      const maxQuotes = bookData.options?.maxQuotes ?? 20

      const scrapingResult = await scraper.scrapeQuotes(quotesUrl, {
        minLikes,
        maxQuotes,
        maxPages: 10,
        includePageNumbers: bookData.options?.includePageNumbers || false
      })

      if (!scrapingResult.success) {
        throw new Error(scrapingResult.error || 'Failed to scrape quotes from Goodreads')
      }

      const quotes = scrapingResult.quotes
      let savedQuotesCount = 0
      const errors = []

      // Upload cover to Supabase Storage if downloadCover is enabled
      // Cover URL is passed from frontend (extracted via JSON-LD in metadata API)
      let storedCoverUrl = null
      const coverSourceUrl = bookData.coverImageUrl

      if (bookData.options?.downloadCover && coverSourceUrl) {
        try {
          const stored = await ensureCoverInStorage(serviceSupabase, {
            isbn: bookData.isbn13 || bookData.isbn,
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

      // Find existing book with priority: ISBN-13 → source_url → fuzzy match
      let bookId = null
      let existingBook = null

      // 1. Try ISBN-13 match (most reliable)
      if (bookData.isbn13) {
        const { data } = await serviceSupabase
          .from('books')
          .select('id')
          .eq('isbn_13', bookData.isbn13)
          .maybeSingle()
        existingBook = data
      }

      // 2. Try source_url match (same Goodreads page)
      if (!existingBook) {
        const { data } = await serviceSupabase
          .from('books')
          .select('id')
          .eq('source_url', goodreadsLink)
          .maybeSingle()
        existingBook = data
      }

      // 3. Try exact title+author match
      if (!existingBook) {
        const { data } = await serviceSupabase
          .from('books')
          .select('id')
          .eq('title', bookData.bookTitle)
          .eq('author', bookData.author)
          .maybeSingle()
        existingBook = data
      }

      // 4. Try fuzzy matching for different editions (e.g., "Nudge" vs "Nudge: Improving...")
      if (!existingBook) {
        const fuzzyResult = await findBestMatch(
          serviceSupabase,
          { title: bookData.bookTitle, author: bookData.author },
          { threshold: 0.85 }
        )
        if (fuzzyResult.match) {
          existingBook = { id: fuzzyResult.match.id }
          if (process.env.NODE_ENV === 'development') {
            console.log(`[Scrape] Fuzzy matched to existing book: "${fuzzyResult.match.title}" by ${fuzzyResult.match.author}`)
          }
        }
      }

      if (existingBook) {
        bookId = existingBook.id
      } else {
        // Create new book
        const { data: newBook, error: bookError } = await serviceSupabase
          .from('books')
          .insert({
            title: bookData.bookTitle,
            author: bookData.author,
            cover_url: storedCoverUrl || bookData.coverImageUrl || null,
            thumbnail_url: storedCoverUrl || bookData.coverImageUrl || null,
            isbn: bookData.isbn || null,
            isbn_13: bookData.isbn13 || null,
            asin: bookData.asin || null,
            publication_year: bookData.publicationYear || null,
            publisher: bookData.publisher || null,
            source_url: goodreadsLink
          })
          .select('id')
          .single()

        if (bookError) {
          throw new Error(`Failed to create book: ${bookError.message}`)
        }
        bookId = newBook.id
      }

      // Batch insert quotes (source_url consolidated to books table)
      const quotesToInsert = quotes.map(quote => ({
        content: quote.content,
        book_id: bookId,
        category: 'general',
        source: 'crawled',
        page_number: quote.page_number || null
      }))

      const { data: inserted, error: insertError } = await serviceSupabase
        .from('quotes')
        .upsert(quotesToInsert, {
          onConflict: 'book_id,content',
          ignoreDuplicates: true
        })
        .select('id')

      if (insertError) {
        console.error('Error batch inserting quotes:', insertError)
        errors.push(`Failed to save quotes: ${insertError.message}`)
      } else {
        savedQuotesCount = inserted?.length || 0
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
          nonEnglishQuotesRejected: scrapingResult.metadata.nonEnglishQuotesRejected,
          errors: errors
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
