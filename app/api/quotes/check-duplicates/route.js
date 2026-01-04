import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  normalizeQuoteContent,
  categorizeMatch,
  sortByMatchType,
  MATCH_TYPES
} from '@/lib/quote-similarity'

/**
 * POST /api/quotes/check-duplicates
 * Check for similar quotes before saving a new quote
 */
export async function POST(request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const body = await request.json()
    const { content, bookId, bookTitle, bookAuthor } = body

    // Validate input
    if (!content || content.trim().length < 10) {
      return NextResponse.json({
        hasDuplicates: false,
        exactMatch: null,
        similarQuotes: [],
        suggestions: { canSaveExisting: false }
      })
    }

    const normalizedContent = normalizeQuoteContent(content)

    // Check for exact duplicate in user's own quotes (same book)
    // Optimized: fetch smaller batches and stop early if found
    if (user && bookId) {
      const { data: userQuotes } = await supabase
        .from('quotes')
        .select(`
          id,
          content,
          book_id,
          books!inner (
            id,
            title,
            author,
            cover_url
          )
        `)
        .eq('user_id', user.id)
        .eq('book_id', bookId)
        .limit(50) // Reduced limit - most users have <50 quotes per book

      if (userQuotes && userQuotes.length > 0) {
        // Check for content match using normalized comparison
        const userExactMatch = userQuotes.find(q =>
          normalizeQuoteContent(q.content) === normalizedContent
        )

        if (userExactMatch) {
          return NextResponse.json({
            hasDuplicates: true,
            exactMatch: {
              id: userExactMatch.id,
              content: userExactMatch.content,
              isOwnQuote: true,
              book: {
                id: userExactMatch.books.id,
                title: userExactMatch.books.title,
                author: userExactMatch.books.author,
                coverUrl: userExactMatch.books.cover_url
              }
            },
            similarQuotes: [],
            suggestions: {
              canSaveExisting: false,
              message: 'You already have this exact quote saved from this book.'
            }
          })
        }
      }
    }

    // Use database function for fuzzy matching
    const { data: similarQuotesRaw, error: rpcError } = await supabase
      .rpc('find_similar_quotes', {
        p_content: content,
        p_book_id: bookId || null,
        p_user_id: user?.id || null,
        p_threshold: 0.4,
        p_limit: 15
      })

    if (rpcError) {
      console.error('Similarity search RPC error:', rpcError)
      // Fallback: return no duplicates if RPC fails
      return NextResponse.json({
        hasDuplicates: false,
        exactMatch: null,
        similarQuotes: [],
        suggestions: { canSaveExisting: false }
      })
    }

    // If no similar quotes found
    if (!similarQuotesRaw || similarQuotesRaw.length === 0) {
      return NextResponse.json({
        hasDuplicates: false,
        exactMatch: null,
        similarQuotes: [],
        suggestions: { canSaveExisting: false }
      })
    }

    // Categorize and enrich results
    const similarQuotes = similarQuotesRaw.map(quote => {
      const matchType = categorizeMatch(
        quote,
        bookId,
        bookTitle,
        bookAuthor
      )

      return {
        id: quote.id,
        content: quote.content,
        similarity: quote.similarity_score,
        matchType,
        source: quote.source || 'user',
        isOwnQuote: user ? quote.user_id === user.id : false,
        saveCount: quote.save_count || 0,
        book: {
          id: quote.book_id,
          title: quote.book_title,
          author: quote.book_author,
          coverUrl: quote.book_cover_url
        }
      }
    })

    // Sort by match type priority
    const sortedQuotes = sortByMatchType(similarQuotes)

    // Filter out user's own quotes from suggestions (they can't save their own)
    const savableQuotes = sortedQuotes.filter(q => !q.isOwnQuote)

    // Find recommended quote (highest priority savable quote)
    const recommendedQuote = savableQuotes.length > 0 ? savableQuotes[0] : null

    return NextResponse.json({
      hasDuplicates: sortedQuotes.length > 0,
      exactMatch: null,
      similarQuotes: sortedQuotes.slice(0, 10), // Limit to 10 results
      suggestions: {
        canSaveExisting: savableQuotes.length > 0,
        recommendedQuoteId: recommendedQuote?.id || null,
        totalFound: sortedQuotes.length
      }
    })

  } catch (error) {
    console.error('Check duplicates API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
