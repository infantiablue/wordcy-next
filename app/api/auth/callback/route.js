import { createServerClient } from '@supabase/ssr'
import { cookies, headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { sendWelcomeEmail } from '@/lib/email'
import { logAuthEvent, AUTH_EVENTS } from '@/lib/auth-logger'

export async function GET(request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const next = requestUrl.searchParams.get('next') ?? '/dashboard'

  // Detect HTTPS from headers (reliable on Vercel)
  const forwardedProto = request.headers.get('x-forwarded-proto')
  const isSecure = forwardedProto === 'https' || requestUrl.protocol === 'https:'

  // Handle production behind load balancers (Vercel)
  const forwardedHost = request.headers.get('x-forwarded-host')
  const protocol = isSecure ? 'https' : 'http'

  let redirectBase
  if (forwardedHost) {
    redirectBase = `${protocol}://${forwardedHost}`
  } else {
    redirectBase = requestUrl.origin
  }

  if (code) {
    const cookieStore = await cookies()

    // Create response FIRST so we can set cookies on it
    let response = NextResponse.redirect(`${redirectBase}${next}`)

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              // Set cookies on RESPONSE object directly
              response.cookies.set(name, value, {
                ...options,
                secure: isSecure,
                sameSite: 'lax',
                path: '/',
              })
            })
          },
        },
      }
    )

    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error && data?.user) {
      const user = data.user

      // Check if user is new (created within last 60 seconds)
      // and send welcome email - fire-and-forget pattern
      let isNewUser = false
      if (user.email) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('created_at, username')
          .eq('id', user.id)
          .single()

        if (profile) {
          const createdAt = new Date(profile.created_at).getTime()
          isNewUser = Date.now() - createdAt < 60000 // 60 seconds

          if (isNewUser) {
            // Fire-and-forget - don't await to prevent blocking redirect
            sendWelcomeEmail(user.email, profile.username || 'there')

            // Redirect new users without username to onboarding
            if (!profile.username) {
              const onboardingResponse = NextResponse.redirect(`${redirectBase}/onboarding/username?signup=1`)
              // Copy auth cookies from original response to new response
              response.cookies.getAll().forEach(cookie => {
                onboardingResponse.cookies.set(cookie.name, cookie.value, {
                  secure: isSecure,
                  sameSite: 'lax',
                  path: '/',
                })
              })
              response = onboardingResponse
            }
          }
        }
      }

      // Log auth success event (fire-and-forget)
      const headersList = await headers()
      const forwardedFor = headersList.get('x-forwarded-for')
      const ipAddress = forwardedFor ? forwardedFor.split(',')[0].trim() : headersList.get('x-real-ip')
      logAuthEvent({
        eventType: isNewUser ? AUTH_EVENTS.SIGNUP_SUCCESS : AUTH_EVENTS.LOGIN_SUCCESS,
        provider: 'oauth',
        userId: user.id,
        email: user.email,
        userAgent: headersList.get('user-agent'),
        ipAddress
      })

      return response
    }

    // Log callback error when code exchange fails
    const headersList = await headers()
    const errorForwardedFor = headersList.get('x-forwarded-for')
    const errorIpAddress = errorForwardedFor ? errorForwardedFor.split(',')[0].trim() : headersList.get('x-real-ip')
    logAuthEvent({
      eventType: AUTH_EVENTS.CALLBACK_ERROR,
      errorMessage: error?.message || 'Code exchange failed',
      errorCode: error?.code,
      userAgent: headersList.get('user-agent'),
      ipAddress: errorIpAddress
    })
  }

  return NextResponse.redirect(`${redirectBase}/auth/login?error=auth_failed`)
}
