/**
 * Twitter/X posting utilities
 * Shared configuration and functions for tweet composition
 */

export const TWEET_CONFIG = {
  maxLength: 280,
  defaultHashtags: '#BookTwitter #QOTD'
}

/**
 * Compose tweet text with quote, attribution, and hashtags
 * Note: URL is not included because X API posts don't generate card previews
 * from URLs in tweet text. The cleaner format without URL looks better.
 * @param {Object} quote - Quote object with id, content, author, book_title, source
 * @param {string} hashtags - Hashtags to append (from database config)
 * @returns {string} Composed tweet text
 */
export function composeTweet(quote, hashtags = TWEET_CONFIG.defaultHashtags) {
  const attribution = `\n\n— ${quote.author}, ${quote.book_title}`
  const hashtagsSuffix = hashtags ? `\n\n${hashtags}` : ''

  const reservedLength = attribution.length + hashtagsSuffix.length + 2 // +2 for quotes
  const maxQuoteLength = TWEET_CONFIG.maxLength - reservedLength

  let displayContent = quote.content
  if (displayContent.length > maxQuoteLength) {
    displayContent = displayContent.substring(0, maxQuoteLength - 3) + '...'
  }

  return `"${displayContent}"${attribution}${hashtagsSuffix}`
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
