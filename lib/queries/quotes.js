import { cache } from 'react'

/**
 * Shared quote fetching utilities
 * Used by quote detail page, OG image generation, and other components
 */

/**
 * Get a quote by ID with book details (cached per-request)
 * Simpler version for OG routes that need basic quote data
 * @param {Object} supabase - Supabase client
 * @param {string} id - Quote UUID
 * @param {boolean} requirePublic - If true, only return public quotes
 * @returns {Object|null} Quote with book details or null
 */
export const getQuoteById = cache(async (supabase, id, requirePublic = false) => {
  let query = supabase
    .from('quotes')
    .select('id, content, is_public, books(title, author)')
    .eq('id', id)

  if (requirePublic) {
    query = query.eq('is_public', true)
  }

  const { data, error } = await query.single()

  if (error || !data) {
    return null
  }

  return {
    id: data.id,
    content: data.content,
    is_public: data.is_public,
    author: data.books?.author || 'Unknown',
    book_title: data.books?.title || 'Unknown',
  }
})

/**
 * Truncate content with simple max length
 * For OG image routes that need basic truncation
 * @param {string} content - Text to truncate
 * @param {number} maxLength - Maximum length (default: 300)
 * @returns {string} Truncated content with ellipsis if needed
 */
export function truncateQuoteContent(content, maxLength = 300) {
  if (content.length <= maxLength) return content
  return content.substring(0, maxLength - 3) + '...'
}

/**
 * Fetch a quote by ID from the unified quotes table
 * Supports redirect lookup for old crawled_quotes IDs
 *
 * @param {object} supabase - Supabase client instance
 * @param {string} id - Quote ID (UUID)
 * @param {object} options - Fetch options
 * @param {boolean} options.includeProfile - Whether to fetch user profile (default: false)
 * @returns {Promise<object|null>} Quote data, redirect info, or null if not found
 */
export async function fetchQuoteById(supabase, id, options = {}) {
  const { includeProfile = false } = options

  // Try unified quotes table first
  const { data: quote, error: quoteError } = await supabase
    .from('quotes')
    .select(`
      id,
      content,
      page_number,
      is_public,
      source,
      source_url,
      save_count,
      like_count,
      created_at,
      user_id,
      books (id, title, author, cover_url, thumbnail_url)
    `)
    .eq('id', id)
    .or('is_public.eq.true,source.eq.crawled')
    .single()

  if (quoteError && quoteError.code !== 'PGRST116') {
    throw quoteError
  }

  if (quote) {
    // Optionally fetch profile for user quotes
    let profile = null
    if (includeProfile && quote.user_id) {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('username, avatar_url')
        .eq('id', quote.user_id)
        .single()
      profile = profileData
    }

    return { ...quote, profiles: profile }
  }

  // Check if this is an old crawled_quotes ID that needs redirect
  const { data: redirectData, error: redirectError } = await supabase
    .from('quote_redirects')
    .select('new_id')
    .eq('old_id', id)
    .single()

  if (redirectError && redirectError.code !== 'PGRST116') {
    throw redirectError
  }

  if (redirectData) {
    return { redirect: `/q/${redirectData.new_id}`, newId: redirectData.new_id }
  }

  return null
}

/**
 * Fetch a quote for OG image generation
 * Follows redirects automatically and returns the final quote
 *
 * @param {object} supabase - Supabase client instance
 * @param {string} id - Quote ID (UUID)
 * @returns {Promise<object|null>} Quote data or null if not found
 */
export async function fetchQuoteForOG(supabase, id) {
  const result = await fetchQuoteById(supabase, id, { includeProfile: false })

  // If redirect found, fetch the actual quote
  if (result?.redirect && result.newId) {
    return fetchQuoteById(supabase, result.newId, { includeProfile: false })
  }

  return result
}
