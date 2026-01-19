/**
 * Shared constants for Reddit image generation
 * Used by both /api/og/reddit and admin/twitter-posting page
 */

// Image size dimensions for Reddit r/QuotesPorn
// Each size includes width, height, and display label for UI
export const REDDIT_SIZES = {
  landscape: { width: 1200, height: 630, label: 'Landscape (1200×630)' },
  'landscape-2x': { width: 2400, height: 1350, label: 'Landscape 2x (2400×1350)' },
  square: { width: 1080, height: 1080, label: 'Square (1080×1080)' },
  portrait: { width: 1080, height: 1920, label: 'Portrait (1080×1920)' },
}

// Default size for Reddit images
export const DEFAULT_REDDIT_SIZE = 'landscape'

/**
 * Get dimensions for a Reddit size
 * @param {string} size - Size key from REDDIT_SIZES
 * @returns {{ width: number, height: number }} Dimensions object
 */
export function getRedditDimensions(size) {
  return REDDIT_SIZES[size] || REDDIT_SIZES[DEFAULT_REDDIT_SIZE]
}

/**
 * Check if size is valid
 * @param {string} size - Size key to validate
 * @returns {boolean} True if valid size
 */
export function isValidRedditSize(size) {
  return size in REDDIT_SIZES
}
