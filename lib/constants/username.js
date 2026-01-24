/**
 * Username validation constants and helper function
 */

export const USERNAME_MIN_LENGTH = 3
export const USERNAME_MAX_LENGTH = 20
export const USERNAME_PATTERN = /^[a-zA-Z0-9_]+$/

// Reserved usernames that cannot be used
export const RESERVED_USERNAMES = [
  'admin',
  'api',
  'auth',
  'blog',
  'books',
  'dashboard',
  'explore',
  'help',
  'home',
  'login',
  'logout',
  'onboarding',
  'profile',
  'quotes',
  'settings',
  'signup',
  'support',
  'terms',
  'user',
  'users',
  'wordcy',
  'www',
  'zen',
  'u',
  'author',
  'authors',
  'book',
  'books-browse',
  'q',
  'privacy',
  'about',
  'contact',
  'faq',
]

/**
 * Validates a username and returns validation result
 * @param {string} username - The username to validate
 * @returns {{ valid: boolean, error: string | null, normalized: string | null }}
 */
export function validateUsername(username) {
  // Normalize: trim and lowercase
  const normalized = username?.trim().toLowerCase()

  // Check if empty
  if (!normalized) {
    return {
      valid: false,
      error: 'Username is required',
      normalized: null,
    }
  }

  // Check minimum length
  if (normalized.length < USERNAME_MIN_LENGTH) {
    return {
      valid: false,
      error: `Username must be at least ${USERNAME_MIN_LENGTH} characters`,
      normalized: null,
    }
  }

  // Check maximum length
  if (normalized.length > USERNAME_MAX_LENGTH) {
    return {
      valid: false,
      error: `Username must be at most ${USERNAME_MAX_LENGTH} characters`,
      normalized: null,
    }
  }

  // Check pattern (alphanumeric and underscores only)
  if (!USERNAME_PATTERN.test(normalized)) {
    return {
      valid: false,
      error: 'Username can only contain letters, numbers, and underscores',
      normalized: null,
    }
  }

  // Check if reserved
  if (RESERVED_USERNAMES.includes(normalized)) {
    return {
      valid: false,
      error: 'This username is reserved',
      normalized: null,
    }
  }

  return {
    valid: true,
    error: null,
    normalized,
  }
}
