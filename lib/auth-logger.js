/**
 * Auth event logger utility
 * Logs authentication events to the auth_events table for monitoring
 */

import { createServiceClient } from '@/lib/supabase/service'

/**
 * Log an authentication event
 * Fire-and-forget pattern - never blocks auth flow
 *
 * @param {Object} params
 * @param {string} params.eventType - 'signup_attempt', 'signup_success', 'signup_error', 'login_attempt', 'login_success', 'login_error', 'callback_error'
 * @param {string} [params.provider] - 'google', 'x', 'email'
 * @param {string} [params.userId] - User UUID if available
 * @param {string} [params.email] - User email if available
 * @param {string} [params.errorMessage] - Error message if error event
 * @param {string} [params.errorCode] - Error code if error event
 * @param {string} [params.userAgent] - Browser user agent
 * @param {string} [params.ipAddress] - Client IP address
 * @param {Object} [params.metadata] - Additional metadata
 */
export async function logAuthEvent({
  eventType,
  provider = null,
  userId = null,
  email = null,
  errorMessage = null,
  errorCode = null,
  userAgent = null,
  ipAddress = null,
  metadata = {}
}) {
  try {
    const supabase = createServiceClient()

    await supabase.from('auth_events').insert({
      event_type: eventType,
      provider,
      user_id: userId,
      email,
      error_message: errorMessage,
      error_code: errorCode,
      user_agent: userAgent,
      ip_address: ipAddress,
      metadata
    })
  } catch (error) {
    // Fire-and-forget - log error but don't throw
    console.error('[Auth Logger] Failed to log event:', error.message)
  }
}

/**
 * Event type constants
 */
export const AUTH_EVENTS = {
  SIGNUP_ATTEMPT: 'signup_attempt',
  SIGNUP_SUCCESS: 'signup_success',
  SIGNUP_ERROR: 'signup_error',
  LOGIN_ATTEMPT: 'login_attempt',
  LOGIN_SUCCESS: 'login_success',
  LOGIN_ERROR: 'login_error',
  CALLBACK_ERROR: 'callback_error'
}
