/**
 * API route for client-side auth event logging
 * Called from signup/login pages to log attempts
 */

import { headers } from 'next/headers'
import { logAuthEvent, AUTH_EVENTS } from '@/lib/auth-logger'

// Valid event types that can be logged from client
const ALLOWED_CLIENT_EVENTS = [
  AUTH_EVENTS.SIGNUP_ATTEMPT,
  AUTH_EVENTS.LOGIN_ATTEMPT
]

export async function POST(request) {
  try {
    const body = await request.json()
    const { eventType, provider, metadata = {} } = body

    // Validate event type - only allow attempt events from client
    if (!ALLOWED_CLIENT_EVENTS.includes(eventType)) {
      return Response.json(
        { error: 'Invalid event type' },
        { status: 400 }
      )
    }

    // Validate provider
    if (provider && !['google', 'x', 'email'].includes(provider)) {
      return Response.json(
        { error: 'Invalid provider' },
        { status: 400 }
      )
    }

    // Get user agent and IP from headers
    const headersList = await headers()
    const userAgent = headersList.get('user-agent')
    // Get IP from x-forwarded-for (first IP in chain) or x-real-ip
    const forwardedFor = headersList.get('x-forwarded-for')
    const ipAddress = forwardedFor ? forwardedFor.split(',')[0].trim() : headersList.get('x-real-ip')

    // Log the event (fire-and-forget)
    await logAuthEvent({
      eventType,
      provider,
      userAgent,
      ipAddress,
      metadata
    })

    return Response.json({ ok: true })
  } catch (error) {
    // Don't expose internal errors
    console.error('[Auth Log Event] Error:', error.message)
    return Response.json({ ok: true }) // Return success even on error to not block client
  }
}
