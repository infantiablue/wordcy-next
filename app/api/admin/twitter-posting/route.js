import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { verifyAdminAccess } from '@/lib/admin'
import { composeTweet } from '@/lib/twitter-utils'

async function verifyAdmin() {
  return verifyAdminAccess(createServerSupabase)
}

/**
 * Call the post-random-quote Edge Function
 * @param {Object} payload - Request body for Edge Function
 * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
 */
async function callPostEdgeFunction(payload) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    return { success: false, error: 'Supabase configuration missing', status: 500 }
  }

  try {
    const edgeFunctionUrl = `${supabaseUrl}/functions/v1/post-random-quote`
    const response = await fetch(edgeFunctionUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json',
        'X-Manual-Post': 'true'
      },
      body: JSON.stringify(payload)
    })

    const result = await response.json()

    if (result.success) {
      return {
        success: true,
        data: {
          tweet_id: result.tweet_id,
          tweet_url: result.tweet_url
        }
      }
    } else {
      return {
        success: false,
        error: result.error || result.message || 'Failed to post tweet'
      }
    }
  } catch (fetchError) {
    console.error('Error calling Edge Function:', fetchError)
    return { success: false, error: 'Failed to call posting service' }
  }
}

/**
 * GET - Fetch config, stats, and recent posts
 */
export async function GET() {
  try {
    const { authorized } = await verifyAdmin()
    if (!authorized) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin access required' },
        { status: 401 }
      )
    }

    const service = createServiceClient()

    // Fetch config
    const { data: config, error: configError } = await service
      .from('twitter_config')
      .select('*')
      .limit(1)
      .single()

    if (configError) {
      console.error('Error fetching twitter config:', configError)
    }

    // Fetch recent posts (last 50)
    const { data: recentPosts, error: postsError } = await service
      .from('twitter_posts')
      .select('*')
      .order('posted_at', { ascending: false })
      .limit(50)

    if (postsError) {
      console.error('Error fetching twitter posts:', postsError)
    }

    // Calculate stats
    const now = new Date()
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

    const posts = recentPosts || []
    const totalPosts = posts.filter(p => p.tweet_id).length
    const postsThisWeek = posts.filter(p => p.tweet_id && new Date(p.posted_at) >= oneWeekAgo).length
    const postsThisMonth = posts.filter(p => p.tweet_id && new Date(p.posted_at) >= oneMonthAgo).length
    const failedPosts = posts.filter(p => p.error_message).length
    const successRate = totalPosts > 0 ? Math.round((totalPosts / (totalPosts + failedPosts)) * 100) : 100

    // Count unposted quotes (queue size) - parallel queries for performance
    // User quotes: source != 'crawled' (or null/user), is_public, not posted
    // Crawled quotes: source = 'crawled', not posted
    const [userQuotesResult, crawledQuotesResult] = await Promise.all([
      service
        .from('quotes')
        .select('*', { count: 'exact', head: true })
        .eq('is_public', true)
        .is('posted_to_twitter_at', null)
        .or('source.is.null,source.eq.user'),
      service
        .from('quotes')
        .select('*', { count: 'exact', head: true })
        .eq('source', 'crawled')
        .is('posted_to_twitter_at', null)
    ])

    const userQuotesQueue = userQuotesResult.count || 0
    const crawledQuotesQueue = crawledQuotesResult.count || 0
    const queueSize = userQuotesQueue + crawledQuotesQueue

    return NextResponse.json({
      success: true,
      config: config || {
        enabled: false,
        schedule_times: ['08:00', '12:00', '17:00', '21:00'],
        quote_source: 'both',
        timezone: 'Asia/Ho_Chi_Minh',
        hashtags: '#BookTwitter #QOTD'
      },
      stats: {
        totalPosts,
        postsThisWeek,
        postsThisMonth,
        successRate,
        queueSize,
        userQuotesQueue,
        crawledQuotesQueue
      },
      recentPosts: posts
    })

  } catch (error) {
    console.error('Unexpected error in twitter-posting GET:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * PUT - Update config settings
 */
export async function PUT(request) {
  try {
    const { authorized } = await verifyAdmin()
    if (!authorized) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin access required' },
        { status: 401 }
      )
    }

    const body = await request.json().catch(() => ({}))
    const { enabled, schedule_times, quote_source, timezone, hashtags } = body

    const service = createServiceClient()

    // Build update object with only provided fields
    const updateData = {}
    if (typeof enabled === 'boolean') updateData.enabled = enabled
    if (Array.isArray(schedule_times)) updateData.schedule_times = schedule_times
    if (quote_source) updateData.quote_source = quote_source
    if (timezone) updateData.timezone = timezone
    if (typeof hashtags === 'string') updateData.hashtags = hashtags

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: 'No valid fields to update' },
        { status: 400 }
      )
    }

    // Get existing config id
    const { data: existingConfig } = await service
      .from('twitter_config')
      .select('id')
      .limit(1)
      .single()

    if (!existingConfig) {
      return NextResponse.json(
        { error: 'Config not found' },
        { status: 404 }
      )
    }

    const { data, error } = await service
      .from('twitter_config')
      .update(updateData)
      .eq('id', existingConfig.id)
      .select()
      .single()

    if (error) {
      console.error('Error updating twitter config:', error)
      return NextResponse.json(
        { error: 'Failed to update config' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Config updated successfully',
      config: data
    })

  } catch (error) {
    console.error('Unexpected error in twitter-posting PUT:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * DELETE - Reset Wordcy's X posting history and requeue previously posted quotes.
 * This does not remove tweets from X.
 */
export async function DELETE() {
  try {
    const { authorized } = await verifyAdmin()
    if (!authorized) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin access required' },
        { status: 401 }
      )
    }

    const service = createServiceClient()
    const { count: resetQuotes, error: quotesError } = await service
      .from('quotes')
      .update({ posted_to_twitter_at: null }, { count: 'exact' })
      .not('posted_to_twitter_at', 'is', null)

    if (quotesError) {
      console.error('Error requeuing X quotes:', quotesError)
      return NextResponse.json(
        { error: 'Failed to reset X posting' },
        { status: 500 }
      )
    }

    const { count: deletedPosts, error: postsError } = await service
      .from('twitter_posts')
      .delete({ count: 'exact' })
      .not('id', 'is', null)

    if (postsError) {
      console.error('Error clearing X post history:', postsError)
      return NextResponse.json(
        { error: 'Quotes were requeued, but X post history could not be cleared. Retry the reset.' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'X posting reset successfully',
      resetQuotes: resetQuotes || 0,
      deletedPosts: deletedPosts || 0,
    })
  } catch (error) {
    console.error('Unexpected error resetting X posting:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * POST - Manual actions: preview next quote or post now
 */
export async function POST(request) {
  try {
    const { authorized } = await verifyAdmin()
    if (!authorized) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin access required' },
        { status: 401 }
      )
    }

    const body = await request.json().catch(() => ({}))
    const { action, customContent, quoteId, quoteSource } = body

    if (!action || !['preview', 'post'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be "preview" or "post"' },
        { status: 400 }
      )
    }

    // Short-circuit: if posting with custom content, skip quote fetching
    if (action === 'post' && customContent && quoteId && quoteSource) {
      const result = await callPostEdgeFunction({ customContent, quoteId, quoteSource })

      if (result.status === 500) {
        return NextResponse.json({ error: result.error }, { status: 500 })
      }

      return NextResponse.json({
        success: result.success,
        action: 'post',
        message: result.success ? 'Tweet posted successfully' : result.error,
        ...(result.data || {})
      })
    }

    const service = createServiceClient()

    // Get config for quote source preference and hashtags
    const { data: config } = await service
      .from('twitter_config')
      .select('quote_source, hashtags')
      .limit(1)
      .single()

    const configQuoteSource = config?.quote_source || 'both'
    const configHashtags = config?.hashtags ?? '#BookTwitter #QOTD'

    // Fetch a random unposted quote
    let quote = null

    if (configQuoteSource === 'both' || configQuoteSource === 'quotes') {
      // Try user quotes
      const { data: userQuotes } = await service
        .from('quotes')
        .select(`
          id,
          content,
          books!inner (title, author)
        `)
        .eq('is_public', true)
        .is('posted_to_twitter_at', null)
        .order('created_at', { ascending: false })
        .limit(100)

      if (userQuotes && userQuotes.length > 0 && (configQuoteSource === 'quotes' || Math.random() < 0.5)) {
        const randomIndex = Math.floor(Math.random() * userQuotes.length)
        const q = userQuotes[randomIndex]
        quote = {
          id: q.id,
          content: q.content,
          author: q.books.author,
          book_title: q.books.title,
          source: 'quotes'
        }
      }
    }

    if (!quote && (configQuoteSource === 'both' || configQuoteSource === 'crawled_quotes' || configQuoteSource === 'crawled')) {
      // Try crawled quotes (now unified in quotes table with source='crawled')
      const { data: crawledQuotes } = await service
        .from('quotes')
        .select('id, content, books!inner(title, author)')
        .eq('source', 'crawled')
        .is('posted_to_twitter_at', null)
        .order('created_at', { ascending: false })
        .limit(100)

      if (crawledQuotes && crawledQuotes.length > 0) {
        const randomIndex = Math.floor(Math.random() * crawledQuotes.length)
        const q = crawledQuotes[randomIndex]
        quote = {
          id: q.id,
          content: q.content,
          author: q.books.author,
          book_title: q.books.title,
          source: 'crawled'
        }
      }
    }

    if (!quote) {
      return NextResponse.json({
        success: false,
        message: 'No unposted quotes available'
      })
    }

    // Compose tweet text using shared utility with config hashtags
    const tweetText = composeTweet(quote, configHashtags)

    if (action === 'preview') {
      return NextResponse.json({
        success: true,
        action: 'preview',
        quote,
        tweetText,
        characterCount: tweetText.length
      })
    }

    // action === 'post' without custom content - Post to X via Edge Function
    const result = await callPostEdgeFunction({
      customContent: customContent || undefined,
      quoteId: quoteId || undefined,
      quoteSource: quoteSource || undefined
    })

    if (result.status === 500) {
      return NextResponse.json({ error: result.error }, { status: 500 })
    }

    return NextResponse.json({
      success: result.success,
      action: 'post',
      message: result.success ? 'Tweet posted successfully' : result.error,
      ...(result.data || {})
    })

  } catch (error) {
    console.error('Unexpected error in twitter-posting POST:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
