/**
 * Utility functions for the Wordcy application
 */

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
