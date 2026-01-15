import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'

/**
 * Pinterest OAuth Configuration
 */
const PINTEREST_TOKEN_URL = 'https://api.pinterest.com/v5/oauth/token'
const PINTEREST_USER_URL = 'https://api.pinterest.com/v5/user_account'
const PINTEREST_BOARDS_URL = 'https://api.pinterest.com/v5/boards'

/**
 * GET /api/admin/pinterest-auth/callback
 * Handles the OAuth callback from Pinterest
 * Exchanges authorization code for access tokens
 */
export async function GET(request) {
  try {
    const url = new URL(request.url)
    const code = url.searchParams.get('code')
    const state = url.searchParams.get('state')
    const error = url.searchParams.get('error')

    // Check for OAuth errors
    if (error) {
      const errorDesc = url.searchParams.get('error_description') || error
      console.error('Pinterest OAuth error:', errorDesc)
      return NextResponse.redirect(
        new URL(`/admin/twitter-posting?pinterest_error=${encodeURIComponent(errorDesc)}`, request.url)
      )
    }

    // Verify state matches
    const storedState = request.cookies.get('pinterest_oauth_state')?.value
    if (!state || state !== storedState) {
      console.error('Pinterest OAuth state mismatch')
      return NextResponse.redirect(
        new URL('/admin/twitter-posting?pinterest_error=Invalid%20OAuth%20state', request.url)
      )
    }

    if (!code) {
      return NextResponse.redirect(
        new URL('/admin/twitter-posting?pinterest_error=No%20authorization%20code', request.url)
      )
    }

    const clientId = process.env.PINTEREST_CLIENT_ID
    const clientSecret = process.env.PINTEREST_CLIENT_SECRET

    if (!clientId || !clientSecret) {
      return NextResponse.redirect(
        new URL('/admin/twitter-posting?pinterest_error=Pinterest%20credentials%20not%20configured', request.url)
      )
    }

    // Build redirect URI
    const baseUrl = `${url.protocol}//${url.host}`
    const redirectUri = `${baseUrl}/api/admin/pinterest-auth/callback`

    // Exchange code for tokens
    const tokenResponse = await fetch(PINTEREST_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': 'Basic ' + Buffer.from(`${clientId}:${clientSecret}`).toString('base64'),
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        continuous_refresh: 'true', // Enable 60-day refresh tokens
      }),
    })

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text()
      console.error('Pinterest token exchange failed:', errorData)
      return NextResponse.redirect(
        new URL('/admin/twitter-posting?pinterest_error=Token%20exchange%20failed', request.url)
      )
    }

    const tokenData = await tokenResponse.json()
    const {
      access_token,
      refresh_token,
      expires_in,
      scope,
    } = tokenData

    // Calculate expiration time
    const expiresAt = new Date(Date.now() + (expires_in * 1000))

    // Store tokens in database using service client
    const supabase = createServiceClient()

    // Delete any existing tokens first
    await supabase
      .from('pinterest_tokens')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000')

    // Insert new tokens
    const { error: insertError } = await supabase
      .from('pinterest_tokens')
      .insert({
        access_token,
        refresh_token,
        expires_at: expiresAt.toISOString(),
        scopes: scope ? scope.split(',') : ['boards:read', 'pins:write'],
      })

    if (insertError) {
      console.error('Error storing Pinterest tokens:', insertError)
      return NextResponse.redirect(
        new URL('/admin/twitter-posting?pinterest_error=Failed%20to%20store%20tokens', request.url)
      )
    }

    // Fetch user info to verify connection
    const userResponse = await fetch(PINTEREST_USER_URL, {
      headers: {
        'Authorization': `Bearer ${access_token}`,
      },
    })

    let username = 'Pinterest User'
    if (userResponse.ok) {
      const userData = await userResponse.json()
      username = userData.username || userData.business_name || 'Pinterest User'
    }

    // Fetch user's boards for initial selection
    const boardsResponse = await fetch(PINTEREST_BOARDS_URL, {
      headers: {
        'Authorization': `Bearer ${access_token}`,
      },
    })

    let boardCount = 0
    if (boardsResponse.ok) {
      const boardsData = await boardsResponse.json()
      boardCount = boardsData.items?.length || 0
    }

    // Clear the state cookie
    const response = NextResponse.redirect(
      new URL(`/admin/twitter-posting?pinterest_success=true&pinterest_user=${encodeURIComponent(username)}&pinterest_boards=${boardCount}`, request.url)
    )
    response.cookies.delete('pinterest_oauth_state')

    return response
  } catch (error) {
    console.error('Pinterest OAuth callback error:', error)
    return NextResponse.redirect(
      new URL('/admin/twitter-posting?pinterest_error=Callback%20processing%20failed', request.url)
    )
  }
}
