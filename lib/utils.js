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

import { FONTS } from '@/lib/constants/fonts'

/**
 * Get Tailwind font class from font name
 * Derives the class from the centralized FONTS array
 * @param {string} fontName - Display font name
 * @returns {string} - Tailwind font class
 */
export function getFontClass(fontName) {
  const font = FONTS.find(f => f.value === fontName || f.name === fontName)
  return font?.category === 'serif' ? 'font-serif' : 'font-sans'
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

/**
 * Regex pattern for validating UUIDs
 * Matches standard UUID format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
 */
export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Validate UUID format
 * @param {string} id - String to validate
 * @returns {boolean} - True if valid UUID
 */
export function isValidUUID(id) {
  if (!id) return false
  return UUID_REGEX.test(id)
}

/**
 * Format date string to short format (e.g., "Jan 24, 2026")
 * @param {string} dateString - ISO date string to format
 * @param {Object} options - Intl.DateTimeFormat options
 * @returns {string} - Formatted date string or 'Never' if invalid
 */
export function formatDateShort(dateString, options = {}) {
  if (!dateString) return 'Never'
  try {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      ...options
    })
  } catch {
    return 'Invalid date'
  }
}

/**
 * Group items by first letter with "0-9" support
 * Used for alphabetical listings (authors, books)
 * @param {Array} items - Items to group
 * @param {string} keyField - Field to use for grouping (e.g., 'name', 'title')
 * @param {Object} options - Configuration options
 * @param {boolean} options.stripArticles - Whether to strip leading articles (A, An, The)
 * @returns {{ grouped: Object, letters: string[] }}
 */
export function groupByFirstLetter(items, keyField, { stripArticles = false } = {}) {
  const grouped = items.reduce((acc, item) => {
    let value = item[keyField] || ''
    if (stripArticles) {
      value = value.replace(/^["'\[\(]+/, '').replace(/^(A |An |The )/i, '')
    }
    let firstLetter = value[0]?.toUpperCase() || '#'
    if (/\d/.test(firstLetter)) firstLetter = '0-9'
    if (!acc[firstLetter]) acc[firstLetter] = []
    acc[firstLetter].push(item)
    return acc
  }, {})

  const letters = Object.keys(grouped).sort((a, b) => {
    if (a === '0-9') return -1
    if (b === '0-9') return 1
    return a.localeCompare(b)
  })

  return { grouped, letters }
}
