import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { verifyAdminAccess } from '@/lib/admin'
import { composePinTitle, composePinDescription } from '@/lib/pinterest-utils'

async function verifyAdmin() {
  return verifyAdminAccess(createServerSupabase)
}

/**
 * Call the post-pinterest-quote Edge Function
 * @param {Object} payload - Request body for Edge Function
 * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
 */
async function callPinterestEdgeFunction(payload) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    return { success: false, error: 'Supabase configuration missing', status: 500 }
  }

  try {
    const edgeFunctionUrl = `${supabaseUrl}/functions/v1/post-pinterest-quote`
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
          pin_id: result.pin_id,
          pin_url: result.pin_url
        }
      }
    } else {
      return {
        success: false,
        error: result.error || result.message || 'Failed to post pin'
      }
    }
  } catch (fetchError) {
    console.error('Error calling Pinterest Edge Function:', fetchError)
    return { success: false, error: 'Failed to call Pinterest posting service' }
  }
}

/**
 * GET - Fetch config, stats, recent posts, and connection status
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

    // Fetch config, tokens, and recent posts in parallel
    const [configResult, tokensResult, postsResult] = await Promise.all([
      service.from('pinterest_config').select('*').limit(1).single(),
      service.from('pinterest_tokens').select('id, expires_at, scopes').limit(1).single(),
      service.from('pinterest_posts').select('*').order('posted_at', { ascending: false }).limit(50)
    ])

    const config = configResult.data
    const tokens = tokensResult.data
    const recentPosts = postsResult.data || []

    // Check connection status
    const isConnected = !!tokens
    const tokenExpiry = tokens?.expires_at ? new Date(tokens.expires_at) : null
    const isTokenValid = tokenExpiry && tokenExpiry > new Date()

    // Calculate stats
    const now = new Date()
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

    const posts = recentPosts || []
    const totalPosts = posts.filter(p => p.pin_id).length
    const postsThisWeek = posts.filter(p => p.pin_id && new Date(p.posted_at) >= oneWeekAgo).length
    const postsThisMonth = posts.filter(p => p.pin_id && new Date(p.posted_at) >= oneMonthAgo).length
    const failedPosts = posts.filter(p => p.error_message).length
    const successRate = totalPosts > 0 ? Math.round((totalPosts / (totalPosts + failedPosts)) * 100) : 100

    // Count unposted quotes (queue size)
    const [userQuotesResult, crawledQuotesResult] = await Promise.all([
      service
        .from('quotes')
        .select('*', { count: 'exact', head: true })
        .eq('is_public', true)
        .is('posted_to_pinterest_at', null)
        .or('source.is.null,source.eq.user'),
      service
        .from('quotes')
        .select('*', { count: 'exact', head: true })
        .eq('source', 'crawled')
        .is('posted_to_pinterest_at', null)
    ])

    const userQuotesQueue = userQuotesResult.count || 0
    const crawledQuotesQueue = crawledQuotesResult.count || 0
    const queueSize = userQuotesQueue + crawledQuotesQueue

    return NextResponse.json({
      success: true,
      connectionStatus: {
        isConnected,
        isTokenValid,
        tokenExpiry: tokenExpiry?.toISOString() || null,
        scopes: tokens?.scopes || []
      },
      config: config || {
        enabled: false,
        schedule_times: ['09:00', '14:00', '19:00'],
        quote_source: 'both',
        timezone: 'Asia/Ho_Chi_Minh',
        board_id: null,
        board_name: null,
        default_hashtags: '#BookQuotes #Reading #Literature',
        image_template: 'editorial'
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
    console.error('Unexpected error in pinterest-posting GET:', error)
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
    const { enabled, schedule_times, quote_source, timezone, board_id, board_name, default_hashtags, image_template, image_shape, image_font } = body

    const service = createServiceClient()

    // Build update object with only provided fields
    const updateData = {}
    if (typeof enabled === 'boolean') updateData.enabled = enabled
    if (Array.isArray(schedule_times)) updateData.schedule_times = schedule_times
    if (quote_source) updateData.quote_source = quote_source
    if (timezone) updateData.timezone = timezone
    if (board_id !== undefined) updateData.board_id = board_id
    if (board_name !== undefined) updateData.board_name = board_name
    if (typeof default_hashtags === 'string') updateData.default_hashtags = default_hashtags
    if (image_template && ['editorial', 'gradient', 'book-hero'].includes(image_template)) {
      updateData.image_template = image_template
    }
    if (image_shape && ['square', 'landscape', 'portrait'].includes(image_shape)) {
      updateData.image_shape = image_shape
    }
    // Accept any font from the profile settings list
    if (image_font && typeof image_font === 'string') {
      updateData.image_font = image_font
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: 'No valid fields to update' },
        { status: 400 }
      )
    }

    // Get existing config id
    const { data: existingConfig } = await service
      .from('pinterest_config')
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
      .from('pinterest_config')
      .update(updateData)
      .eq('id', existingConfig.id)
      .select()
      .single()

    if (error) {
      console.error('Error updating pinterest config:', error)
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
    console.error('Unexpected error in pinterest-posting PUT:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * POST - Manual actions: preview next quote, post now, or fetch boards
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
    const { action, customTitle, customDescription, quoteId, quoteSource, previewTemplate, previewShape, previewFont } = body

    if (!action || !['preview', 'post', 'fetch_boards'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be "preview", "post", or "fetch_boards"' },
        { status: 400 }
      )
    }

    const service = createServiceClient()

    // Handle fetch_boards action
    if (action === 'fetch_boards') {
      const { data: tokens } = await service
        .from('pinterest_tokens')
        .select('access_token')
        .limit(1)
        .single()

      if (!tokens) {
        return NextResponse.json({
          success: false,
          message: 'Pinterest not connected'
        })
      }

      try {
        const boardsResponse = await fetch('https://api.pinterest.com/v5/boards', {
          headers: {
            'Authorization': `Bearer ${tokens.access_token}`,
          },
        })

        if (!boardsResponse.ok) {
          throw new Error('Failed to fetch boards')
        }

        const boardsData = await boardsResponse.json()
        return NextResponse.json({
          success: true,
          action: 'fetch_boards',
          boards: boardsData.items || []
        })
      } catch (fetchError) {
        console.error('Error fetching Pinterest boards:', fetchError)
        return NextResponse.json({
          success: false,
          message: 'Failed to fetch boards from Pinterest'
        })
      }
    }

    // Short-circuit: if posting with custom content
    if (action === 'post' && quoteId && quoteSource) {
      const result = await callPinterestEdgeFunction({
        customTitle,
        customDescription,
        quoteId,
        quoteSource
      })

      if (result.status === 500) {
        return NextResponse.json({ error: result.error }, { status: 500 })
      }

      return NextResponse.json({
        success: result.success,
        action: 'post',
        message: result.success ? 'Pin posted successfully' : result.error,
        ...(result.data || {})
      })
    }

    // Get config for quote source preference, hashtags, template, shape, and font
    const { data: config } = await service
      .from('pinterest_config')
      .select('quote_source, default_hashtags, board_id, image_template, image_shape, image_font')
      .limit(1)
      .single()

    if (!config?.board_id) {
      return NextResponse.json({
        success: false,
        message: 'Pinterest board not configured'
      })
    }

    const configQuoteSource = config?.quote_source || 'both'
    const configHashtags = config?.default_hashtags ?? '#BookQuotes #Reading #Literature'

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
        .is('posted_to_pinterest_at', null)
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

    if (!quote && (configQuoteSource === 'both' || configQuoteSource === 'crawled')) {
      // Try crawled quotes
      const { data: crawledQuotes } = await service
        .from('quotes')
        .select('id, content, books!inner(title, author)')
        .eq('source', 'crawled')
        .is('posted_to_pinterest_at', null)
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

    // Compose pin content
    const pinTitle = composePinTitle(quote)
    const pinDescription = composePinDescription(quote, configHashtags)

    // For preview action, use values from request body (current UI state) if provided
    // Otherwise fall back to saved config values
    const template = previewTemplate || config?.image_template || 'editorial'
    const shape = previewShape || config?.image_shape || 'portrait'
    const font = previewFont || config?.image_font || 'Merriweather'

    // Use request origin for preview (works in localhost and production)
    const { origin } = new URL(request.url)
    // Use URLSearchParams to properly encode parameters (handles spaces in font names)
    // Add timestamp for cache busting during preview
    const params = new URLSearchParams({ id: quote.id, template, shape, font, t: Date.now().toString() })
    const imageUrl = `${origin}/api/og/pinterest?${params.toString()}`

    if (action === 'preview') {
      return NextResponse.json({
        success: true,
        action: 'preview',
        quote,
        pinTitle,
        pinDescription,
        imageUrl,
        titleLength: pinTitle.length,
        descriptionLength: pinDescription.length
      })
    }

    // action === 'post' - Post to Pinterest via Edge Function
    const result = await callPinterestEdgeFunction({
      customTitle: customTitle || undefined,
      customDescription: customDescription || undefined,
      quoteId: quoteId || undefined,
      quoteSource: quoteSource || undefined
    })

    if (result.status === 500) {
      return NextResponse.json({ error: result.error }, { status: 500 })
    }

    return NextResponse.json({
      success: result.success,
      action: 'post',
      message: result.success ? 'Pin posted successfully' : result.error,
      ...(result.data || {})
    })

  } catch (error) {
    console.error('Unexpected error in pinterest-posting POST:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
