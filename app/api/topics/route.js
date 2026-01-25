import { createClient } from '@/lib/supabase/server'
import { getTopTopics } from '@/lib/queries/topics'
import { NextResponse } from 'next/server'

/**
 * GET /api/topics
 * Returns top topics for onboarding and other public use cases
 * Query params:
 *   - limit: number of topics to return (default 12, max 50)
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = Math.min(parseInt(searchParams.get('limit') || '12', 10), 50)

    const supabase = await createClient()
    const topics = await getTopTopics(supabase, limit)

    // Return with cache headers for CDN caching (5 min cache, 10 min stale-while-revalidate)
    return NextResponse.json({ topics }, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600'
      }
    })
  } catch (error) {
    console.error('Error fetching topics:', error)
    return NextResponse.json(
      { error: 'Failed to fetch topics' },
      { status: 500 }
    )
  }
}
