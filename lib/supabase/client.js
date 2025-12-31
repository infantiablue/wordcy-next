import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        // Read cookies normally
        getAll() {
          const cookies = document.cookie.split(';').map(cookie => {
            const [name, ...rest] = cookie.trim().split('=')
            return { name, value: rest.join('=') }
          })
          return cookies
        },
        // PREVENT browser from writing cookies - server handles this
        // This prevents insecure cookies (without Secure flag) from
        // overwriting the secure cookies set by server-side middleware
        setAll() {
          // No-op: Let server-side middleware handle cookie writes
        },
      },
    }
  )
}
