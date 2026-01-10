/**
 * Utility functions for the Wordcy application
 */

/**
 * Log error message only in development environment
 * Use this instead of console.error to prevent logs in production
 * @param {...any} args - Arguments to pass to console.error
 */
export function devError(...args) {
  if (process.env.NODE_ENV === 'development') {
    console.error(...args)
  }
}

/**
 * Get book cover URL with fallback
 * Prefers thumbnail_url, falls back to cover_url
 * @param {Object} book - Book object with thumbnail_url and/or cover_url
 * @returns {string|null} - Cover URL or null if none available
 */
export function getBookCoverUrl(book) {
  return book?.thumbnail_url || book?.cover_url || null
}

/**
 * Escape special characters for SQL ILIKE pattern matching
 * Prevents SQL injection in pattern matching queries
 * @param {string} str - String to escape
 * @returns {string} - Escaped string safe for ILIKE patterns
 */
export function escapeSqlPattern(str) {
  if (!str) return ''
  return str.replace(/[%_\\]/g, '\\$&')
}

/**
 * Count words in text content
 * @param {string} content - Text to count words in
 * @returns {number} - Word count
 */
export function getWordCount(content) {
  if (!content) return 0
  return content.trim().split(/\s+/).filter(Boolean).length
}

/**
 * Check if URL is from Supabase storage
 * Used to determine whether to use Next.js Image or native img
 * @param {string} url - URL to check
 * @returns {boolean} - True if URL is from Supabase
 */
export function isSupabaseImage(url) {
  if (!url) return false
  return url.includes('.supabase.co/')
}

/**
 * Get Tailwind font class from font name
 * Maps display font names to Tailwind font family classes
 * @param {string} fontName - Display font name
 * @returns {string} - Tailwind font class
 */
export function getFontClass(fontName) {
  const fontMap = {
    'Inter': 'font-sans',
    'Roboto': 'font-sans',
    'Open Sans': 'font-sans',
    'Lato': 'font-sans',
    'Montserrat': 'font-sans',
    'Source Sans Pro': 'font-sans',
    'Nunito': 'font-sans',
    'Raleway': 'font-sans',
    'Ubuntu': 'font-sans',
    'Merriweather': 'font-serif',
    'Playfair Display': 'font-serif',
    'Lora': 'font-serif',
    'Crimson Text': 'font-serif',
    'Libre Baskerville': 'font-serif'
  }
  return fontMap[fontName] || 'font-sans'
}

/**
 * Fisher-Yates shuffle algorithm
 * Creates a new shuffled array without mutating the original
 * @param {Array} array - Array to shuffle
 * @returns {Array} - New shuffled array
 */
export function shuffleArray(array) {
  const shuffled = [...array]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

/**
 * Regex pattern for validating Goodreads URLs
 * Accepts both www.goodreads.com and goodreads.com
 * Matches /book/show/ and /work/quotes/ paths
 */
export const GOODREADS_URL_PATTERN = /^https:\/\/(www\.)?goodreads\.com\/(work\/quotes|book\/show)\/\d+/

/**
 * Validate Goodreads URL format
 * @param {string} url - URL to validate
 * @returns {boolean} - True if URL is a valid Goodreads book/quotes URL
 */
export function isValidGoodreadsUrl(url) {
  if (!url) return false
  return GOODREADS_URL_PATTERN.test(url)
}
