/**
 * Admin API route for fetching auth events
 */

import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { verifyAdminAccess } from '@/lib/admin'

export async function GET(request) {
  // Verify admin access
  const { authorized } = await verifyAdminAccess(createClient)
  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(request.url)
    const eventType = searchParams.get('eventType') || ''
    const dateRange = searchParams.get('dateRange') || '7d'

    // Use service client to bypass RLS
    const supabase = createServiceClient()

    // Calculate date filter
    let dateFilter = null
    const now = new Date()
    switch (dateRange) {
      case '24h':
        dateFilter = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()
        break
      case '7d':
        dateFilter = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
        break
      case '30d':
        dateFilter = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()
        break
      default:
        dateFilter = null
    }

    // Build query
    let query = supabase
      .from('auth_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100)

    if (eventType) {
      query = query.eq('event_type', eventType)
    }

    if (dateFilter) {
      query = query.gte('created_at', dateFilter)
    }

    const { data: events, error } = await query

    if (error) {
      console.error('[Admin Auth Events] Query error:', error.message)
      return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 })
    }

    // Calculate stats
    const stats = {
      total: events?.length || 0,
      successes: events?.filter(e => e.event_type.includes('success')).length || 0,
      errors: events?.filter(e => e.event_type.includes('error')).length || 0
    }

    return NextResponse.json({ events: events || [], stats })
  } catch (error) {
    console.error('[Admin Auth Events] Error:', error.message)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
