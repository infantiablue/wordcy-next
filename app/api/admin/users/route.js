import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { verifyAdminAccess } from '@/lib/admin'
import { escapeSqlPattern } from '@/lib/utils'

/**
 * Admin API endpoint to fetch users with emails and quote counts
 * Supports pagination and server-side search
 */
export async function GET(request) {
  try {
    // Authenticate admin access
    const { authorized } = await verifyAdminAccess(createServerSupabase)

    if (!authorized) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin access required' },
        { status: 401 }
      )
    }

    // Parse query parameters
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '20', 10)
    const search = searchParams.get('search') || ''

    // Use service client for privileged access
    const service = createServiceClient()

    // Calculate offset for pagination
    const offset = (page - 1) * limit

    // Build base query for profiles
    let profilesQuery = service
      .from('profiles')
      .select('id, username, avatar_url, created_at')
      .order('created_at', { ascending: false })

    let countQuery = service
      .from('profiles')
      .select('*', { count: 'exact', head: true })

    // Fetch auth users to build email lookup and apply search
    const { data: authData, error: authError } = await service.auth.admin.listUsers({
      page: 1,
      perPage: 1000
    })

    if (authError) {
      console.error('Error fetching auth users:', authError)
      return NextResponse.json(
        { error: 'Failed to fetch users' },
        { status: 500 }
      )
    }

    // Build auth map for email lookup
    const authMap = new Map()
    authData?.users?.forEach(u => {
      const providers = u.app_metadata?.providers || [u.app_metadata?.provider || 'email']
      const formattedProviders = providers.map(p =>
        p === 'x' ? 'X' : p.charAt(0).toUpperCase() + p.slice(1)
      )
      authMap.set(u.id, {
        email: u.email,
        last_sign_in_at: u.last_sign_in_at,
        provider: formattedProviders.join(', ')
      })
    })

    // If search is provided, filter by email or username
    let filteredUserIds = null
    if (search) {
      const searchLower = search.toLowerCase()
      const escapedSearch = escapeSqlPattern(search)

      // Find matching user IDs from auth (email search)
      const emailMatchIds = []
      authMap.forEach((value, id) => {
        if (value.email?.toLowerCase().includes(searchLower)) {
          emailMatchIds.push(id)
        }
      })

      // For username search, we need to query profiles
      const { data: usernameMatches } = await service
        .from('profiles')
        .select('id')
        .ilike('username', `%${escapedSearch}%`)

      const usernameMatchIds = usernameMatches?.map(p => p.id) || []

      // Combine unique IDs
      filteredUserIds = [...new Set([...emailMatchIds, ...usernameMatchIds])]

      if (filteredUserIds.length === 0) {
        // No matches found
        return NextResponse.json({
          users: [],
          total: 0,
          page,
          totalPages: 0,
          stats: await getGlobalStats(service)
        })
      }

      // Apply filter to queries
      profilesQuery = profilesQuery.in('id', filteredUserIds)
      countQuery = countQuery.in('id', filteredUserIds)
    }

    // Get total count (with search filter if applied)
    const { count: totalUsers } = await countQuery

    // Apply pagination
    const { data: profiles, error: profilesError } = await profilesQuery
      .range(offset, offset + limit - 1)

    if (profilesError) {
      console.error('Error fetching profiles:', profilesError)
      return NextResponse.json(
        { error: 'Failed to fetch users' },
        { status: 500 }
      )
    }

    // Get user IDs from current page for quote counts
    const pageUserIds = profiles?.map(p => p.id) || []

    // Fetch quote counts using aggregation (avoid N+1)
    const { data: quoteCounts } = await service
      .from('user_saves')
      .select('user_id')
      .in('user_id', pageUserIds)

    // Count quotes per user
    const quoteCountMap = new Map()
    quoteCounts?.forEach(qs => {
      const count = quoteCountMap.get(qs.user_id) || 0
      quoteCountMap.set(qs.user_id, count + 1)
    })

    // Build final users array
    const users = profiles?.map(profile => {
      const auth = authMap.get(profile.id) || {}
      return {
        id: profile.id,
        email: auth.email || 'Unknown',
        username: profile.username || null,
        avatar_url: profile.avatar_url || null,
        quotesCount: quoteCountMap.get(profile.id) || 0,
        created_at: profile.created_at,
        last_sign_in_at: auth.last_sign_in_at,
        provider: auth.provider || 'Email'
      }
    }) || []

    // Get global stats (from full dataset, not paginated)
    const stats = await getGlobalStats(service)

    return NextResponse.json({
      users,
      total: totalUsers || 0,
      page,
      totalPages: Math.ceil((totalUsers || 0) / limit),
      stats
    })

  } catch (error) {
    console.error('Unexpected error in admin users API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * Get global user stats from full dataset
 */
async function getGlobalStats(service) {
  // Total users
  const { count: total } = await service
    .from('profiles')
    .select('*', { count: 'exact', head: true })

  // Users with username
  const { count: withUsername } = await service
    .from('profiles')
    .select('*', { count: 'exact', head: true })
    .not('username', 'is', null)

  return {
    total: total || 0,
    withUsername: withUsername || 0,
    withoutUsername: (total || 0) - (withUsername || 0)
  }
}
