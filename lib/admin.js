/**
 * Centralized admin utilities
 * Provides shared constants and functions for admin authentication
 */

export const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'dangtruong@gmail.com'

/**
 * Check if an email is the admin email
 * @param {string} email - Email to check
 * @returns {boolean}
 */
export function isAdmin(email) {
  return email === ADMIN_EMAIL
}

/**
 * Verify admin access for API routes (server-side)
 * @param {Function} createServerSupabase - The server supabase client creator
 * @returns {Promise<{authorized: boolean, user: object|null, supabase: object|null}>}
 */
export async function verifyAdminAccess(createServerSupabase) {
  const supabase = await createServerSupabase()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user || user.email !== ADMIN_EMAIL) {
    return { authorized: false, user: null, supabase: null }
  }
  return { authorized: true, user, supabase }
}
