/**
 * Quote similarity utilities for duplicate detection
 */

import { normalizeAuthor, bookSimilarity, normalizeText } from './string-similarity'

/**
 * Normalize quote content for comparison
 * Removes punctuation, collapses whitespace, lowercases
 * Must match the database generated column logic
 * @param {string} content - Quote content
 * @returns {string} - Normalized content
 */
export function normalizeQuoteContent(content) {
  return normalizeText(content)
}

/**
 * Calculate a simple hash for exact duplicate checking
 * Uses DJB2-style string hash for fast client-side comparison
 * Note: Not cryptographically secure, suitable only for deduplication
 * @param {string} content - Normalized content
 * @returns {string} - Hash string (hex)
 */
export function hashContent(content) {
  const normalized = normalizeQuoteContent(content)
  // Simple hash for client-side use
  let hash = 0
  for (let i = 0; i < normalized.length; i++) {
    const char = normalized.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32bit integer
  }
  return hash.toString(16)
}

/**
 * Match types for categorizing similar quotes
 */
export const MATCH_TYPES = {
  SAME_BOOK: 'same_book',
  SAME_EDITION: 'same_edition',
  SAME_AUTHOR: 'same_author',
  OTHER: 'other'
}

/**
 * Categorize a quote match based on book similarity
 * @param {Object} quote - Quote with book info
 * @param {string} quote.book_id - Quote's book ID
 * @param {string} quote.book_title - Quote's book title
 * @param {string} quote.book_author - Quote's book author
 * @param {string} targetBookId - Target book ID user is adding to
 * @param {string} targetBookTitle - Target book title
 * @param {string} targetBookAuthor - Target book author
 * @returns {string} - Match type from MATCH_TYPES
 */
export function categorizeMatch(quote, targetBookId, targetBookTitle, targetBookAuthor) {
  // Exact same book
  if (quote.book_id === targetBookId) {
    return MATCH_TYPES.SAME_BOOK
  }

  // Check if same book but different edition using bookSimilarity
  const bookSim = bookSimilarity(
    { title: quote.book_title, author: quote.book_author },
    { title: targetBookTitle, author: targetBookAuthor }
  )

  if (bookSim >= 0.7) {
    return MATCH_TYPES.SAME_EDITION
  }

  // Same author but different book
  const quoteAuthor = normalizeAuthor(quote.book_author)
  const targetAuthorNorm = normalizeAuthor(targetBookAuthor)

  if (quoteAuthor && targetAuthorNorm && quoteAuthor === targetAuthorNorm) {
    return MATCH_TYPES.SAME_AUTHOR
  }

  return MATCH_TYPES.OTHER
}

/**
 * Sort quotes by match type priority
 * Priority: same_book > same_edition > same_author > other
 * @param {Array} quotes - Array of quotes with matchType
 * @returns {Array} - Sorted quotes
 */
export function sortByMatchType(quotes) {
  const priority = {
    [MATCH_TYPES.SAME_BOOK]: 0,
    [MATCH_TYPES.SAME_EDITION]: 1,
    [MATCH_TYPES.SAME_AUTHOR]: 2,
    [MATCH_TYPES.OTHER]: 3
  }

  return [...quotes].sort((a, b) => {
    // First by match type priority
    const typeDiff = priority[a.matchType] - priority[b.matchType]
    if (typeDiff !== 0) return typeDiff

    // Then by similarity score (descending)
    return (b.similarity || 0) - (a.similarity || 0)
  })
}

/**
 * Format similarity score as percentage
 * @param {number} score - Similarity score (0-1)
 * @returns {string} - Formatted percentage
 */
export function formatSimilarity(score) {
  if (typeof score !== 'number') return '0%'
  return `${Math.round(score * 100)}%`
}

/**
 * Get human-readable label for match type
 * @param {string} matchType - Match type from MATCH_TYPES
 * @returns {string} - Human-readable label
 */
export function getMatchTypeLabel(matchType) {
  switch (matchType) {
    case MATCH_TYPES.SAME_BOOK:
      return 'Same book'
    case MATCH_TYPES.SAME_EDITION:
      return 'Same book (different edition)'
    case MATCH_TYPES.SAME_AUTHOR:
      return 'Same author'
    case MATCH_TYPES.OTHER:
      return 'Similar quote'
    default:
      return 'Similar'
  }
}

/**
 * Get color classes for match type badge
 * @param {string} matchType - Match type from MATCH_TYPES
 * @returns {string} - Tailwind color classes
 */
export function getMatchTypeColor(matchType) {
  switch (matchType) {
    case MATCH_TYPES.SAME_BOOK:
      return 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-300'
    case MATCH_TYPES.SAME_EDITION:
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300'
    case MATCH_TYPES.SAME_AUTHOR:
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300'
    case MATCH_TYPES.OTHER:
      return 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
    default:
      return 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
  }
}
