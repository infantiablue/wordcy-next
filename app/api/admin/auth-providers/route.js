import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { verifyAdminAccess } from '@/lib/admin'

const DEFAULT_PROVIDERS = { google: true, twitter: false }

async function verifyAdmin() {
  return verifyAdminAccess(createServerSupabase)
}

/**
 * GET - Fetch auth provider settings (public endpoint for auth pages)
 */
export async function GET() {
  try {
    const service = createServiceClient()

    const { data: config, error } = await service
      .from('app_config')
      .select('auth_providers')
      .limit(1)
      .single()

    if (error) {
      console.error('Error fetching auth providers config:', error)
      // Return defaults if not found
      return NextResponse.json({
        success: true,
        providers: DEFAULT_PROVIDERS
      })
    }

    return NextResponse.json({
      success: true,
      providers: config?.auth_providers || DEFAULT_PROVIDERS
    }, {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      }
    })

  } catch (error) {
    console.error('Unexpected error in auth-providers GET:', error)
    return NextResponse.json({
      success: true,
      providers: DEFAULT_PROVIDERS
    })
  }
}

/**
 * PUT - Update auth provider settings (admin only)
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
    const { providers } = body

    // Validate providers object
    if (!providers || typeof providers !== 'object') {
      return NextResponse.json(
        { error: 'Invalid providers configuration' },
        { status: 400 }
      )
    }

    // Validate provider values are booleans
    const validProviders = ['google', 'twitter']
    for (const provider of validProviders) {
      if (providers[provider] !== undefined && typeof providers[provider] !== 'boolean') {
        return NextResponse.json(
          { error: `Invalid value for ${provider}: must be boolean` },
          { status: 400 }
        )
      }
    }

    // Ensure at least one provider is enabled
    const enabledCount = validProviders.filter(p => providers[p] === true).length
    if (enabledCount === 0) {
      return NextResponse.json(
        { error: 'At least one authentication provider must be enabled' },
        { status: 400 }
      )
    }

    // Build clean providers object with only valid keys
    const cleanProviders = {
      google: providers.google ?? false,
      twitter: providers.twitter ?? false,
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
        auth_providers: cleanProviders,
        updated_at: new Date().toISOString()
      })
      .eq('id', existingConfig.id)
      .select()
      .single()

    if (error) {
      console.error('Error updating auth providers:', error)
      return NextResponse.json(
        { error: 'Failed to update auth providers' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Auth providers updated successfully',
      providers: data.auth_providers
    })

  } catch (error) {
    console.error('Unexpected error in auth-providers PUT:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
