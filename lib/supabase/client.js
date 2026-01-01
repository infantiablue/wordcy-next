import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          // Read cookies normally
          return document.cookie.split('; ').filter(Boolean).map(cookie => {
            const [name, ...rest] = cookie.split('=')
            return { name, value: decodeURIComponent(rest.join('=')) }
          })
        },
        setAll() {
          // NO-OP: Don't let browser client write cookies
          // Middleware handles all cookie writes with proper Secure flag
          // This prevents document.cookie from overwriting server-set
          // cookies that have the Secure flag
        },
      },
    }
  )
}
