/**
 * Core email service for Wordcy
 * Uses Resend for transactional emails with fire-and-forget pattern
 *
 * Pattern: Emails are sent asynchronously without blocking main application flow.
 * Errors are logged but never thrown to prevent email failures from affecting users.
 */

import { Resend } from 'resend'
import WelcomeEmail from './emails/welcome'

// Graceful initialization - warn if not configured but don't crash
const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null

if (!resend) {
  console.warn(
    '[Email] RESEND_API_KEY not configured. Emails will be skipped.'
  )
}

const FROM_EMAIL = 'Wordcy <noreply@wordcy.com>'

/**
 * Send welcome email to new users after OAuth signup
 * Uses fire-and-forget pattern - call without await
 *
 * @param {string} to - Recipient email address
 * @param {string} name - User's display name (optional, defaults to 'there')
 * @returns {Promise<void>}
 *
 * @example
 * // Fire-and-forget usage (recommended)
 * sendWelcomeEmail(user.email, profile.username || 'there')
 */
export async function sendWelcomeEmail(to, name = 'there') {
  if (!resend) {
    console.warn('[Email] Resend not configured, skipping welcome email to:', to)
    return
  }

  try {
    const { data, error } = await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject: 'Your first share-image is one quote away',
      react: WelcomeEmail({ name }),
    })

    if (error) {
      console.error('[Email] Failed to send welcome email:', error)
    }
  } catch (error) {
    console.error('[Email] Error sending welcome email:', error)
    // Don't throw - fire-and-forget pattern
  }
}
