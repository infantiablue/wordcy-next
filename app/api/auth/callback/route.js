import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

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

    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      return response
    }
  }

  return NextResponse.redirect(`${redirectBase}/auth/login?error=auth_failed`)
}
