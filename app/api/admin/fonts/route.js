import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { verifyAdminAccess } from '@/lib/admin'
import { FONTS } from '@/lib/constants/fonts'

async function verifyAdmin() {
  return verifyAdminAccess(createServerSupabase)
}

/**
 * GET - Fetch font configuration (admin only)
 * Returns fonts from app_config or defaults from constants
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

    const { data: config, error } = await service
      .from('app_config')
      .select('fonts, updated_at')
      .limit(1)
      .single()

    if (error || !config?.fonts) {
      // Return default fonts from constants
      return NextResponse.json({
        success: true,
        fonts: FONTS,
        source: 'defaults'
      })
    }

    return NextResponse.json({
      success: true,
      fonts: config.fonts,
      source: 'database',
      updated_at: config.updated_at
    }, {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      }
    })

  } catch (error) {
    console.error('Unexpected error in fonts GET:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * PUT - Update font configuration (admin only)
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
    const { fonts } = body

    // Validate fonts array
    if (!Array.isArray(fonts) || fonts.length === 0) {
      return NextResponse.json(
        { error: 'Invalid fonts: must be a non-empty array' },
        { status: 400 }
      )
    }

    // Validate each font object
    for (const font of fonts) {
      if (!font.name || !font.value || !font.category) {
        return NextResponse.json(
          { error: 'Each font must have name, value, and category' },
          { status: 400 }
        )
      }
      if (!['serif', 'sans-serif'].includes(font.category)) {
        return NextResponse.json(
          { error: 'Font category must be "serif" or "sans-serif"' },
          { status: 400 }
        )
      }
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
        fonts,
        updated_at: new Date().toISOString()
      })
      .eq('id', existingConfig.id)
      .select()
      .single()

    if (error) {
      console.error('Error updating app config:', error)
      return NextResponse.json(
        { error: 'Failed to update fonts' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Font configuration saved successfully',
      fonts: data.fonts
    })

  } catch (error) {
    console.error('Unexpected error in fonts PUT:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
