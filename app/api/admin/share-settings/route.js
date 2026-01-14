import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { verifyAdminAccess } from '@/lib/admin'
import { VALID_TEMPLATE_IDS, DEFAULT_TEMPLATE } from '@/lib/constants/share-templates'

async function verifyAdmin() {
  return verifyAdminAccess(createServerSupabase)
}

/**
 * GET - Fetch share settings (public endpoint for all users)
 */
export async function GET() {
  try {
    const service = createServiceClient()

    const { data: config, error } = await service
      .from('app_config')
      .select('share_template, updated_at')
      .limit(1)
      .single()

    if (error) {
      console.error('Error fetching app config:', error)
      // Return default if not found
      return NextResponse.json({
        success: true,
        config: {
          share_template: DEFAULT_TEMPLATE
        }
      })
    }

    return NextResponse.json({
      success: true,
      config
    }, {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      }
    })

  } catch (error) {
    console.error('Unexpected error in share-settings GET:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * PUT - Update share settings (admin only)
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
    const { share_template } = body

    // Validate template value
    if (!share_template || !VALID_TEMPLATE_IDS.includes(share_template)) {
      return NextResponse.json(
        { error: `Invalid template. Must be one of: ${VALID_TEMPLATE_IDS.join(', ')}` },
        { status: 400 }
      )
    }

    const service = createServiceClient()

    // Get existing config id
    const { data: existingConfig } = await service
      .from('app_config')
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
      .from('app_config')
      .update({
        share_template,
        updated_at: new Date().toISOString()
      })
      .eq('id', existingConfig.id)
      .select()
      .single()

    if (error) {
      console.error('Error updating app config:', error)
      return NextResponse.json(
        { error: 'Failed to update config' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Share settings updated successfully',
      config: data
    })

  } catch (error) {
    console.error('Unexpected error in share-settings PUT:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
