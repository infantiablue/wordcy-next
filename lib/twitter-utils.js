/**
 * Twitter/X posting utilities
 * Shared configuration and functions for tweet composition
 */

export const TWEET_CONFIG = {
  maxLength: 280,
  defaultHashtags: '#BookTwitter #QOTD',
  // Twitter shortens all URLs to this length (t.co)
  twitterUrlLength: 23
}

/**
 * Compose tweet text with quote, attribution, hashtags, and URL for OG card
 * @param {Object} quote - Quote object with id, content, author, book_title, source
 * @param {string} hashtags - Hashtags to append (from database config)
 * @returns {string} Composed tweet text
 */
export function composeTweet(quote, hashtags = TWEET_CONFIG.defaultHashtags) {
  // Build quote URL for OG card preview
  const quoteUrl = `https://wordcy.com/q/${quote.id}`

  const attribution = `\n\n— ${quote.author}, ${quote.book_title}`
  const hashtagsSuffix = hashtags ? `\n\n${hashtags}` : ''
  const urlSuffix = `\n\n${quoteUrl}`

  // Account for URL in character limit (Twitter shortens URLs to ~23 chars)
  // +2 for quotes, +2 for newlines before URL
  const reservedLength = attribution.length + hashtagsSuffix.length + TWEET_CONFIG.twitterUrlLength + 4
  const maxQuoteLength = TWEET_CONFIG.maxLength - reservedLength

  let displayContent = quote.content
  if (displayContent.length > maxQuoteLength) {
    displayContent = displayContent.substring(0, maxQuoteLength - 3) + '...'
  }

  return `"${displayContent}"${attribution}${hashtagsSuffix}${urlSuffix}`
}

/**
 * Format a date as relative time (e.g., "5m ago", "2h ago", "3d ago")
 * @param {string|Date} dateString - Date to format
 * @returns {string} Relative time string
 */
export function formatTimeAgo(dateString) {
  const date = new Date(dateString)
  const now = new Date()
  const diff = now - date
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  return `${days}d ago`
}
