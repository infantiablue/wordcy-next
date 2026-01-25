import { NextResponse } from 'next/server'
import { verifyAdminAccess } from '@/lib/admin'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { categorizeQuote } from '@/lib/ai/generate-quote-topics'
import {
  getUncategorizedQuotesCount,
  getUncategorizedQuotes,
  updateQuoteCategorization,
  refreshTopicCounts,
} from '@/lib/queries/topics'
import { getConfiguredAiModel } from '@/lib/queries/config'

/**
 * GET /api/admin/categorize-quotes
 * Get categorization status and stats
 */
export async function GET() {
  const { authorized } = await verifyAdminAccess(createClient)
  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const supabase = createServiceClient()

    // Get uncategorized count
    const uncategorizedCount = await getUncategorizedQuotesCount(supabase)

    // Get total quotes count
    const { count: totalCount } = await supabase
      .from('quotes')
      .select('id', { count: 'exact', head: true })

    // Get categorized count
    const { count: categorizedCount } = await supabase
      .from('quotes')
      .select('id', { count: 'exact', head: true })
      .not('ai_categorized_at', 'is', null)

    // Get sample categorized quotes for review
    const { data: sampleQuotes } = await supabase
      .from('quotes')
      .select(`
        id,
        content,
        topics,
        primary_topic,
        emotions,
        ai_categorized_at,
        books (title, author)
      `)
      .not('ai_categorized_at', 'is', null)
      .order('ai_categorized_at', { ascending: false })
      .limit(10)

    return NextResponse.json({
      stats: {
        total: totalCount || 0,
        categorized: categorizedCount || 0,
        uncategorized: uncategorizedCount,
        progress: totalCount ? Math.round((categorizedCount / totalCount) * 100) : 0,
      },
      recentCategorizations: sampleQuotes || [],
    })
  } catch (error) {
    console.error('Error fetching categorization stats:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/admin/categorize-quotes
 * Start batch categorization
 * Body: { batchSize?: number } - defaults to 50
 */
export async function POST(request) {
  const { authorized } = await verifyAdminAccess(createClient)
  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json().catch(() => ({}))
    const batchSize = Math.min(body.batchSize || 50, 100) // Max 100 per batch

    const supabase = createServiceClient()

    // Get configured AI model
    const aiModel = await getConfiguredAiModel(supabase)

    // Get uncategorized quotes
    const quotes = await getUncategorizedQuotes(supabase, batchSize)

    if (quotes.length === 0) {
      return NextResponse.json({
        message: 'No uncategorized quotes found',
        processed: 0,
        successful: 0,
        failed: 0,
      })
    }

    // Process quotes
    const results = []
    let successful = 0
    let failed = 0

    for (const quote of quotes) {
      const categorization = await categorizeQuote(
        quote.content,
        quote.books?.title || 'Unknown',
        quote.books?.author || 'Unknown',
        { model: aiModel }
      )

      if (categorization) {
        const updated = await updateQuoteCategorization(supabase, quote.id, categorization)
        if (updated) {
          successful++
          results.push({
            id: quote.id,
            content: quote.content.substring(0, 50) + '...',
            ...categorization,
            success: true,
          })
        } else {
          failed++
          results.push({
            id: quote.id,
            content: quote.content.substring(0, 50) + '...',
            success: false,
            error: 'Failed to update database',
          })
        }
      } else {
        failed++
        results.push({
          id: quote.id,
          content: quote.content.substring(0, 50) + '...',
          success: false,
          error: 'AI categorization failed',
        })
      }

      // Small delay between API calls
      await new Promise((resolve) => setTimeout(resolve, 200))
    }

    // Refresh topic counts after batch
    await refreshTopicCounts(supabase)

    // Get updated stats
    const uncategorizedCount = await getUncategorizedQuotesCount(supabase)

    return NextResponse.json({
      message: `Processed ${quotes.length} quotes`,
      processed: quotes.length,
      successful,
      failed,
      remaining: uncategorizedCount,
      results,
    })
  } catch (error) {
    console.error('Error in batch categorization:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * PATCH /api/admin/categorize-quotes
 * Re-categorize a specific quote
 * Body: { quoteId: string }
 */
export async function PATCH(request) {
  const { authorized } = await verifyAdminAccess(createClient)
  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { quoteId } = await request.json()
    if (!quoteId) {
      return NextResponse.json({ error: 'quoteId is required' }, { status: 400 })
    }

    const supabase = createServiceClient()

    // Get configured AI model
    const aiModel = await getConfiguredAiModel(supabase)

    // Get quote details
    const { data: quote, error: quoteError } = await supabase
      .from('quotes')
      .select(`
        id,
        content,
        books (title, author)
      `)
      .eq('id', quoteId)
      .single()

    if (quoteError || !quote) {
      return NextResponse.json({ error: 'Quote not found' }, { status: 404 })
    }

    // Re-categorize
    const categorization = await categorizeQuote(
      quote.content,
      quote.books?.title || 'Unknown',
      quote.books?.author || 'Unknown',
      { model: aiModel }
    )

    if (!categorization) {
      return NextResponse.json({ error: 'AI categorization failed' }, { status: 500 })
    }

    // Update quote
    const updated = await updateQuoteCategorization(supabase, quoteId, categorization)
    if (!updated) {
      return NextResponse.json({ error: 'Failed to update quote' }, { status: 500 })
    }

    // Refresh topic counts
    await refreshTopicCounts(supabase)

    return NextResponse.json({
      success: true,
      quote: {
        id: quoteId,
        ...categorization,
      },
    })
  } catch (error) {
    console.error('Error re-categorizing quote:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
