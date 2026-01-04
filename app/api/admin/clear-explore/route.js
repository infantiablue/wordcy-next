import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { verifyAdminAccess } from '@/lib/admin'

export async function DELETE(request) {
  try {
    const { authorized } = await verifyAdminAccess(createClient)

    if (!authorized) {
      return NextResponse.json(
        { error: 'Unauthorized access' },
        { status: 401 }
      )
    }

    // Use service client for admin operations
    const serviceSupabase = createServiceClient()

    // Get count before deletion
    const { count: beforeCount } = await serviceSupabase
      .from('quotes')
      .select('*', { count: 'exact', head: true })
      .eq('source', 'crawled')

    // Delete all crawled quotes (Explore section quotes)
    const { error: deleteError } = await serviceSupabase
      .from('quotes')
      .delete()
      .eq('source', 'crawled')

    if (deleteError) {
      console.error('Error deleting crawled quotes:', deleteError)
      return NextResponse.json(
        { error: 'Failed to delete explore quotes' },
        { status: 500 }
      )
    }

    // Get count after deletion to confirm
    const { count: afterCount } = await serviceSupabase
      .from('quotes')
      .select('*', { count: 'exact', head: true })
      .eq('source', 'crawled')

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
    const { authorized } = await verifyAdminAccess(createClient)

    if (!authorized) {
      return NextResponse.json(
        { error: 'Unauthorized access' },
        { status: 401 }
      )
    }

    const serviceSupabase = createServiceClient()

    // Get current count of crawled quotes
    const { count, error } = await serviceSupabase
      .from('quotes')
      .select('*', { count: 'exact', head: true })
      .eq('source', 'crawled')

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
