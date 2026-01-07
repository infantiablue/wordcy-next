/**
 * Book similarity utilities for duplicate detection
 * Extends string-similarity.js with database lookup and edition-aware matching
 */

import {
  normalizeText,
  stringSimilarity,
  titlesOverlap
} from './string-similarity'

/**
 * Extract base title (before colon/subtitle)
 * "Nudge: Improving Decisions..." → "Nudge"
 * @param {string} title - Full book title
 * @returns {string} - Base title without subtitle
 */
export function extractBaseTitle(title) {
  if (!title) return ''
  // Split on common subtitle separators
  const separators = [':', ' - ', ' – ', ' — ']
  let baseTitle = title
  for (const sep of separators) {
    const idx = title.indexOf(sep)
    if (idx > 0 && idx < title.length - 1) {
      baseTitle = title.substring(0, idx)
      break
    }
  }
  return normalizeText(baseTitle)
}

/**
 * Extract first author from author string
 * "Richard H. Thaler, Cass R. Sunstein" → "richard h thaler"
 * @param {string} author - Author string (may contain multiple authors)
 * @returns {string} - Normalized first author name
 */
export function extractFirstAuthor(author) {
  if (!author) return ''
  // Split on common author separators
  const separators = [',', ' and ', ' & ', ';']
  let firstAuthor = author
  for (const sep of separators) {
    const idx = author.toLowerCase().indexOf(sep.toLowerCase())
    if (idx > 0) {
      firstAuthor = author.substring(0, idx)
      break
    }
  }
  // Normalize: remove periods, punctuation, lowercase
  return firstAuthor
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Calculate edition-aware book similarity for database integrity.
 *
 * USE THIS FUNCTION FOR:
 * - Crawler operations (avoiding duplicate book entries)
 * - Database-level book deduplication
 * - Automated book matching where false positives are costly
 *
 * USES STRICT MATCHING:
 * - Author threshold: 0.8 (requires high confidence)
 * - Extracts and compares FIRST author only (handles co-author variations)
 * - Extracts BASE title (before colon/subtitle) for edition matching
 * - Returns semantic isEditionMatch flag
 * - Title weight: 70%, Author weight: 30%
 *
 * For lenient personal collection matching,
 * use bookSimilarity() from lib/string-similarity.js instead.
 *
 * Handles cases like:
 * - "Nudge" vs "Nudge: Improving Decisions..."
 * - "Richard H. Thaler" vs "Richard H. Thaler, Cass R. Sunstein"
 *
 * @param {Object} book1 - First book { title, author }
 * @param {Object} book2 - Second book { title, author }
 * @returns {{ similarity: number, isEditionMatch: boolean }}
 */
export function calculateEditionSimilarity(book1, book2) {
  const baseTitle1 = extractBaseTitle(book1.title)
  const baseTitle2 = extractBaseTitle(book2.title)
  const firstAuthor1 = extractFirstAuthor(book1.author)
  const firstAuthor2 = extractFirstAuthor(book2.author)

  // First authors must match with high confidence
  const authorSimilarity = stringSimilarity(firstAuthor1, firstAuthor2)
  if (authorSimilarity < 0.8) {
    return { similarity: 0, isEditionMatch: false }
  }

  // Check base title similarity
  const baseTitleSimilarity = stringSimilarity(baseTitle1, baseTitle2)

  // Check full title overlap (one contains the other)
  const fullTitle1 = normalizeText(book1.title)
  const fullTitle2 = normalizeText(book2.title)
  const hasOverlap = titlesOverlap(fullTitle1, fullTitle2)

  // Edition match: same base title with high confidence
  const isEditionMatch = baseTitleSimilarity >= 0.9 || hasOverlap

  // Calculate final similarity
  let similarity = 0
  if (isEditionMatch) {
    // High similarity for edition matches
    similarity = Math.max(baseTitleSimilarity, 0.9) * authorSimilarity
  } else {
    // Standard similarity for non-edition matches
    similarity = baseTitleSimilarity * 0.7 + authorSimilarity * 0.3
  }

  return { similarity, isEditionMatch }
}

/**
 * Find similar books in the database
 * @param {Object} supabase - Supabase client
 * @param {Object} bookData - Book to match { title, author }
 * @param {Object} options - Options { threshold, excludeId }
 * @returns {Promise<Array<{ book: Object, similarity: number, isLibraryBook: boolean, isEditionMatch: boolean }>>}
 */
export async function findSimilarBooks(supabase, bookData, options = {}) {
  const { threshold = 0.8, excludeId = null } = options

  const baseTitle = extractBaseTitle(bookData.title)
  const firstAuthor = extractFirstAuthor(bookData.author)

  if (!baseTitle || !firstAuthor) {
    return []
  }

  // Query books that might match
  // Pre-filter at database level to reduce result set, then filter further in JS
  let query = supabase
    .from('books')
    .select('id, title, author, cover_url, thumbnail_url, source_url, isbn_13')
    .or(`title.ilike.%${baseTitle}%,author.ilike.%${firstAuthor}%`)

  if (excludeId) {
    query = query.neq('id', excludeId)
  }

  const { data: books, error } = await query

  if (error || !books) {
    return []
  }

  // Calculate similarity for each book
  const matches = []
  for (const book of books) {
    const { similarity, isEditionMatch } = calculateEditionSimilarity(bookData, book)

    if (similarity >= threshold) {
      matches.push({
        book,
        similarity,
        isLibraryBook: !!book.source_url,
        isEditionMatch
      })
    }
  }

  // Sort by: library books first, then by similarity
  matches.sort((a, b) => {
    if (a.isLibraryBook !== b.isLibraryBook) {
      return a.isLibraryBook ? -1 : 1
    }
    return b.similarity - a.similarity
  })

  return matches
}

/**
 * Find book by definitive identifiers (Google Books ID or ISBN-13).
 * These are exact matches - no fuzzy matching needed.
 *
 * USE THIS BEFORE FUZZY MATCHING:
 * - google_books_id: Identifies exact edition from Google Books
 * - isbn_13: International standard book identifier
 *
 * @param {Object} supabase - Supabase client
 * @param {Object} bookData - Book to match { googleBooksId, isbn13 }
 * @returns {Promise<{ match: Object | null, matchType: string | null }>}
 */
export async function findByIdentifiers(supabase, bookData) {
  const selectFields = 'id, title, author, cover_url, thumbnail_url, source_url, isbn_13, google_books_id'

  // Check Google Books ID first (most specific - identifies exact edition)
  if (bookData.googleBooksId) {
    const { data } = await supabase
      .from('books')
      .select(selectFields)
      .eq('google_books_id', bookData.googleBooksId)
      .limit(1)
      .maybeSingle()

    if (data) {
      return { match: data, matchType: 'google_books_id' }
    }
  }

  // Check ISBN-13 (identifies same book, possibly different source)
  if (bookData.isbn13) {
    const { data } = await supabase
      .from('books')
      .select(selectFields)
      .eq('isbn_13', bookData.isbn13)
      .limit(1)
      .maybeSingle()

    if (data) {
      return { match: data, matchType: 'isbn_13' }
    }
  }

  return { match: null, matchType: null }
}

/**
 * Find the best matching book and return options to the user.
 *
 * IMPORTANT: Never auto-merges. Always returns similar books for user to decide.
 *
 * Matching priority:
 * 1. Exact identifier match (google_books_id or isbn_13) → high confidence match
 * 2. Library book with high fuzzy similarity → recommended match
 * 3. User books with fuzzy similarity → possible matches
 *
 * @param {Object} supabase - Supabase client
 * @param {Object} bookData - Book to match { title, author, googleBooksId, isbn13 }
 * @param {Object} options - Options { threshold }
 * @returns {Promise<{ match: Object | null, similarBooks: Array, autoMerge: boolean, matchType: string | null }>}
 */
export async function findBestMatch(supabase, bookData, options = {}) {
  // Step 1: Check definitive identifiers first (fastest, most accurate)
  const { match: identifierMatch, matchType } = await findByIdentifiers(supabase, bookData)

  if (identifierMatch) {
    // Found exact match by identifier - show to user but don't auto-merge
    return {
      match: identifierMatch,
      similarBooks: [{
        book: identifierMatch,
        similarity: 1.0,
        isLibraryBook: !!identifierMatch.source_url,
        isEditionMatch: true
      }],
      autoMerge: false,  // Always let user decide
      matchType
    }
  }

  // Step 2: Fall back to fuzzy matching
  const similarBooks = await findSimilarBooks(supabase, bookData, options)

  if (similarBooks.length === 0) {
    return { match: null, similarBooks: [], autoMerge: false, matchType: null }
  }

  // Return best match and all similar books for user to decide
  const bestMatch = similarBooks[0]
  return {
    match: bestMatch.book,
    similarBooks,
    autoMerge: false,  // Always let user decide
    matchType: bestMatch.isLibraryBook ? 'fuzzy_library' : 'fuzzy_user'
  }
}
