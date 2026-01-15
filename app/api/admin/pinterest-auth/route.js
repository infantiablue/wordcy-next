import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { verifyAdminAccess } from '@/lib/admin'

/**
 * Pinterest OAuth Configuration
 */
const PINTEREST_AUTH_URL = 'https://www.pinterest.com/oauth/'
const PINTEREST_TOKEN_URL = 'https://api.pinterest.com/v5/oauth/token'
const SCOPES = ['boards:read', 'pins:read', 'pins:write']

/**
 * GET /api/admin/pinterest-auth
 * Initiates the Pinterest OAuth 2.0 flow
 * Redirects to Pinterest consent page
 */
export async function GET(request) {
  try {
    const { authorized } = await verifyAdminAccess(createClient)
    if (!authorized) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const clientId = process.env.PINTEREST_CLIENT_ID
    if (!clientId) {
      return NextResponse.json(
        { error: 'Pinterest client ID not configured' },
        { status: 500 }
      )
    }

    // Get the base URL from the request
    const url = new URL(request.url)
    const baseUrl = `${url.protocol}//${url.host}`
    const redirectUri = `${baseUrl}/api/admin/pinterest-auth/callback`

    // Generate state for CSRF protection
    const state = crypto.randomUUID()

    // Store state in cookie for verification
    const authUrl = new URL(PINTEREST_AUTH_URL)
    authUrl.searchParams.set('client_id', clientId)
    authUrl.searchParams.set('redirect_uri', redirectUri)
    authUrl.searchParams.set('response_type', 'code')
    authUrl.searchParams.set('scope', SCOPES.join(','))
    authUrl.searchParams.set('state', state)

    // Return redirect response with state cookie
    const response = NextResponse.redirect(authUrl.toString())
    response.cookies.set('pinterest_oauth_state', state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 600, // 10 minutes
      path: '/',
    })

    return response
  } catch (error) {
    console.error('Pinterest OAuth initiation error:', error)
    return NextResponse.json(
      { error: 'Failed to initiate Pinterest OAuth' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/admin/pinterest-auth
 * Disconnects Pinterest by removing stored tokens
 */
export async function DELETE() {
  try {
    const { authorized, supabase } = await verifyAdminAccess(createClient)
    if (!authorized) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Delete all Pinterest tokens
    const { error: tokenError } = await supabase
      .from('pinterest_tokens')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000') // Delete all rows

    if (tokenError) {
      console.error('Error deleting Pinterest tokens:', tokenError)
      return NextResponse.json(
        { error: 'Failed to disconnect Pinterest' },
        { status: 500 }
      )
    }

    // Reset board configuration
    const { error: configError } = await supabase
      .from('pinterest_config')
      .update({
        enabled: false,
        board_id: null,
        board_name: null,
      })
      .neq('id', '00000000-0000-0000-0000-000000000000')

    if (configError) {
      console.error('Error resetting Pinterest config:', configError)
    }

    return NextResponse.json({ success: true, message: 'Pinterest disconnected' })
  } catch (error) {
    console.error('Pinterest disconnect error:', error)
    return NextResponse.json(
      { error: 'Failed to disconnect Pinterest' },
      { status: 500 }
    )
  }
}
