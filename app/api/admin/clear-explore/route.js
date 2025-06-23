import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'

const ADMIN_EMAIL = 'dangtruong@gmail.com'

export async function DELETE(request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user || user.email !== ADMIN_EMAIL) {
      return NextResponse.json(
        { error: 'Unauthorized access' },
        { status: 401 }
      )
    }

    // Use service client for admin operations
    const serviceSupabase = createServiceClient()

    // Get count before deletion
    const { count: beforeCount } = await serviceSupabase
      .from('crawled_quotes')
      .select('*', { count: 'exact', head: true })

    // Delete all crawled quotes (Explore section quotes)
    const { error: deleteError } = await serviceSupabase
      .from('crawled_quotes')
      .delete()
      .gte('created_at', '1970-01-01') // Delete all records (matches all dates)

    if (deleteError) {
      console.error('Error deleting crawled quotes:', deleteError)
      return NextResponse.json(
        { error: 'Failed to delete explore quotes' },
        { status: 500 }
      )
    }

    // Get count after deletion to confirm
    const { count: afterCount } = await serviceSupabase
      .from('crawled_quotes')
      .select('*', { count: 'exact', head: true })

    return NextResponse.json({
      success: true,
      message: 'Successfully cleared all quotes from Explore section',
      deletedCount: beforeCount || 0,
      remainingCount: afterCount || 0
    })

  } catch (error) {
    console.error('Clear explore API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Optional: Add GET method to check current count
export async function GET(request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user || user.email !== ADMIN_EMAIL) {
      return NextResponse.json(
        { error: 'Unauthorized access' },
        { status: 401 }
      )
    }

    const serviceSupabase = createServiceClient()

    // Get current count of crawled quotes
    const { count, error } = await serviceSupabase
      .from('crawled_quotes')
      .select('*', { count: 'exact', head: true })

    if (error) {
      console.error('Error counting crawled quotes:', error)
      return NextResponse.json(
        { error: 'Failed to get explore quotes count' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      totalQuotes: count || 0
    })

  } catch (error) {
    console.error('Clear explore GET API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}