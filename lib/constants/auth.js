/**
 * Auth provider configuration constants
 * Centralized to avoid duplication across auth pages and API routes
 */

// Default provider settings - used as fallback when config cannot be fetched
// Note: Supabase OAuth uses 'x' as the provider name (not 'twitter')
export const DEFAULT_PROVIDERS = {
  google: true,
  x: false
}

// Valid provider keys (matches Supabase OAuth provider names)
export const VALID_PROVIDERS = ['google', 'x']

// Provider display configuration for UI rendering
export const PROVIDER_CONFIG = {
  google: {
    name: 'Google',
    description: 'Allow users to sign in with their Google account'
  },
  x: {
    name: 'X (Twitter)',
    description: 'Allow users to sign in with their X (Twitter) account'
  }
}
