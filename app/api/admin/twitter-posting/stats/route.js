import { NextResponse } from 'next/server'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { verifyAdminAccess } from '@/lib/admin'

/**
 * POST - Fetch engagement metrics for tweets from X API
 */
export async function POST(request) {
  const { authorized } = await verifyAdminAccess(createServerSupabase)

  if (!authorized) {
    return NextResponse.json(
      { error: 'Unauthorized: Admin access required' },
      { status: 401 }
    )
  }

  try {
    const body = await request.json()
    const { tweetIds } = body

    if (!tweetIds || !Array.isArray(tweetIds) || tweetIds.length === 0) {
      return NextResponse.json(
        { error: 'tweetIds array is required' },
        { status: 400 }
      )
    }

    // Limit to 100 tweets per request (X API limit)
    const limitedIds = tweetIds.slice(0, 100)

    // X API v2 uses Bearer Token for read operations
    const bearerToken = process.env.X_BEARER_TOKEN

    if (!bearerToken) {
      return NextResponse.json(
        {
          success: false,
          error: 'X API Bearer Token not configured. Add X_BEARER_TOKEN to your environment variables.'
        },
        { status: 500 }
      )
    }

    // Build X API URL with tweet IDs
    const baseUrl = 'https://api.x.com/2/tweets'
    const params = new URLSearchParams({
      ids: limitedIds.join(','),
      'tweet.fields': 'public_metrics'
    })
    const fullUrl = `${baseUrl}?${params.toString()}`

    const response = await fetch(fullUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${bearerToken}`
      }
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('X API error:', response.status, errorText)

      // Check if it's a rate limit error
      if (response.status === 429) {
        return NextResponse.json({
          success: false,
          error: 'Rate limit exceeded. Please try again later.'
        })
      }

      return NextResponse.json({
        success: false,
        error: `X API error: ${response.status}`
      })
    }

    const data = await response.json()

    // Build metrics map from response
    const metrics = {}

    if (data.data && Array.isArray(data.data)) {
      for (const tweet of data.data) {
        const publicMetrics = tweet.public_metrics || {}
        metrics[tweet.id] = {
          impressions: publicMetrics.impression_count || 0,
          likes: publicMetrics.like_count || 0,
          retweets: publicMetrics.retweet_count || 0,
          replies: publicMetrics.reply_count || 0,
          quotes: publicMetrics.quote_count || 0
        }
      }
    }

    // Check for tweets that weren't found (possibly deleted)
    if (data.errors && Array.isArray(data.errors)) {
      for (const error of data.errors) {
        if (error.resource_id) {
          metrics[error.resource_id] = {
            deleted: true,
            error: error.detail || 'Tweet not found'
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      metrics,
      fetched: Object.keys(metrics).length,
      requested: limitedIds.length
    })
  } catch (error) {
    console.error('Error fetching X metrics:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch metrics' },
      { status: 500 }
    )
  }
}
