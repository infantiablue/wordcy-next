import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { fetchQuoteById } from '@/lib/queries/quotes'

function getQuoteId(pathname) {
  const match = pathname.match(/^\/q\/([^/]+)$/)
  return match?.[1] || null
}

function quoteNotFoundResponse() {
  return new NextResponse(
    '<!doctype html><html lang="en"><head><title>Quote not found | Wordcy</title><meta name="robots" content="noindex, follow"></head><body><h1>Quote not found</h1><p>This quote is no longer available.</p><a href="/explore">Explore quotes</a></body></html>',
    {
      status: 404,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Robots-Tag': 'noindex, follow',
      },
    }
  )
}

export async function proxy(request) {
  // Note: www → non-www redirect is handled by vercel.json at the edge (faster)
  // This middleware focuses on Supabase session refresh

  let supabaseResponse = NextResponse.next({ request })

  const quoteId = getQuoteId(request.nextUrl.pathname)
  if (quoteId) {
    try {
      const quoteClient = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        { auth: { autoRefreshToken: false, persistSession: false } }
      )
      const quote = await fetchQuoteById(quoteClient, quoteId)

      if (!quote) {
        return quoteNotFoundResponse()
      }
    } catch (error) {
      // A transient database failure must not turn a valid quote into a 404.
      console.error('Quote availability check failed:', error)
    }
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          // First, set on the request so subsequent server code sees them
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value)
          })

          // Create a NEW response with the modified request
          supabaseResponse = NextResponse.next({ request })

          // Set cookies on the response to send to browser
          cookiesToSet.forEach(({ name, value, options }) => {
            supabaseResponse.cookies.set(name, value, options)
          })
        },
      },
    }
  )

  // IMPORTANT: getUser() validates the token server-side and triggers refresh
  // Do NOT use getSession() here - it doesn't validate the JWT
  await supabase.auth.getUser()

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder assets
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
