import { cache } from 'react'
import { normalizeText } from '@/lib/string-similarity'

/**
 * Pick varied, engaged quotes for a topic-page feature.
 * The regular list retains its database ordering; this only avoids repeating
 * the same quote or book in the three-card editorial summary.
 */
export function selectFeaturedTopicQuotes(quotes = [], limit = 3) {
  const seenContent = new Set()
  const seenBooks = new Set()

  return [...quotes]
    .sort((a, b) => (b.save_count || 0) - (a.save_count || 0) || (b.like_count || 0) - (a.like_count || 0))
    .filter((quote) => {
      const content = normalizeText(quote.content)
      const book = quote.books || {}
      const bookKey = book.id || normalizeText(`${book.title || ''} ${book.author || ''}`)

      if (!content || seenContent.has(content) || (bookKey && seenBooks.has(bookKey))) return false

      seenContent.add(content)
      if (bookKey) seenBooks.add(bookKey)
      return true
    })
    .slice(0, limit)
}

/**
 * Get all topics with quote counts
 * Used for topics index page and sitemap
 * @param {Object} supabase - Supabase client
 */
export const getAllTopics = cache(async (supabase) => {
  const { data: topics, error } = await supabase
    .from('topics')
    .select('*')
    .gt('quote_count', 0)
    .order('quote_count', { ascending: false })

  if (error) {
    console.error('Error fetching topics:', error.message || JSON.stringify(error))
    return []
  }

  return topics || []
})

/**
 * Get topic by slug with quotes
 * Used for topic detail page
 * @param {Object} supabase - Supabase client
 * @param {string} slug - Topic slug
 * @param {number} limit - Number of quotes to return (default 50)
 */
export const getTopicBySlug = cache(async (supabase, slug, limit = 50) => {
  // Get topic details
  const { data: topic, error: topicError } = await supabase
    .from('topics')
    .select('*')
    .eq('slug', slug)
    .single()

  if (topicError || !topic) {
    console.error('Error fetching topic:', topicError?.message || 'Topic not found')
    return null
  }

  // Get quotes for this topic
  const { data: quotes, error: quotesError } = await supabase
    .from('quotes')
    .select(`
      id,
      content,
      topics,
      emotions,
      like_count,
      save_count,
      page_number,
      created_at,
      books (
        id,
        title,
        author,
        thumbnail_url,
        cover_url
      )
    `)
    .eq('primary_topic', slug)
    .eq('is_public', true)
    .order('like_count', { ascending: false })
    .limit(limit)

  if (quotesError) {
    console.error('Error fetching topic quotes:', quotesError.message || JSON.stringify(quotesError))
  }

  return {
    ...topic,
    quotes: quotes || [],
    totalQuotes: topic.quote_count,
  }
})

/**
 * Get top topics by quote count
 * Used for static params generation
 * @param {Object} supabase - Supabase client
 * @param {number} limit - Number of topics to return
 */
export const getTopTopics = cache(async (supabase, limit = 15) => {
  const { data: topics, error } = await supabase
    .from('topics')
    .select('slug, name, quote_count')
    .gt('quote_count', 0)
    .order('quote_count', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('Error fetching top topics:', error.message || JSON.stringify(error))
    return []
  }

  return topics || []
})

/**
 * Get uncategorized quotes count
 * Used for admin dashboard
 * NOTE: Not cached - needs fresh count for batch processing progress
 * @param {Object} supabase - Supabase client
 */
export async function getUncategorizedQuotesCount(supabase) {
  const { count, error } = await supabase
    .from('quotes')
    .select('id', { count: 'exact', head: true })
    .is('ai_categorized_at', null)

  if (error) {
    console.error('Error counting uncategorized quotes:', error.message || JSON.stringify(error))
    return 0
  }

  return count || 0
}

/**
 * Get uncategorized quotes for batch processing
 * NOTE: Not cached - needs fresh data for each batch request
 * @param {Object} supabase - Supabase client
 * @param {number} limit - Number of quotes to return
 */
export async function getUncategorizedQuotes(supabase, limit = 50) {
  const { data: quotes, error } = await supabase
    .from('quotes')
    .select(`
      id,
      content,
      books (
        title,
        author
      )
    `)
    .is('ai_categorized_at', null)
    .order('created_at', { ascending: true })
    .limit(limit)

  if (error) {
    console.error('Error fetching uncategorized quotes:', error.message || JSON.stringify(error))
    return []
  }

  return quotes || []
}

/**
 * Update quote with categorization data
 * @param {Object} supabase - Supabase client
 * @param {string} quoteId - Quote ID
 * @param {Object} data - { topics, primary_topic, emotions }
 */
export async function updateQuoteCategorization(supabase, quoteId, data) {
  const { error } = await supabase
    .from('quotes')
    .update({
      topics: data.topics,
      primary_topic: data.primary_topic,
      emotions: data.emotions,
      ai_categorized_at: new Date().toISOString(),
    })
    .eq('id', quoteId)

  if (error) {
    console.error('Error updating quote categorization:', error.message || JSON.stringify(error))
    return false
  }

  return true
}

/**
 * Refresh all topic counts (admin utility)
 * @param {Object} supabase - Supabase client (service role)
 */
export async function refreshTopicCounts(supabase) {
  const { error } = await supabase.rpc('refresh_topic_counts')

  if (error) {
    console.error('Error refreshing topic counts:', error.message || JSON.stringify(error))
    return false
  }

  return true
}
