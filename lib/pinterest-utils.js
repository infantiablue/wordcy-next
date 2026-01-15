/**
 * Pinterest posting utilities
 * Shared configuration and functions for pin composition
 */

export const PIN_CONFIG = {
  maxTitleLength: 100,
  maxDescriptionLength: 800,
  defaultHashtags: '#BookQuotes #Reading #Literature',
  baseUrl: 'https://wordcy.com'
}

/**
 * Compose pin title from quote content
 * Pinterest titles should be catchy and concise (max 100 chars)
 * @param {Object} quote - Quote object with content
 * @returns {string} Pin title
 */
export function composePinTitle(quote) {
  const content = quote.content || ''

  // If quote is short enough, use it with quotes
  if (content.length <= PIN_CONFIG.maxTitleLength - 2) {
    return `"${content}"`
  }

  // Truncate with ellipsis, accounting for quotes
  const maxLength = PIN_CONFIG.maxTitleLength - 5 // 2 for quotes, 3 for ellipsis
  return `"${content.substring(0, maxLength)}..."`
}

/**
 * Compose pin description with full quote, attribution, and hashtags
 * Pinterest descriptions can be up to 800 chars
 * @param {Object} quote - Quote object with content, author, book_title
 * @param {string} hashtags - Hashtags to append (from database config)
 * @returns {string} Pin description
 */
export function composePinDescription(quote, hashtags = PIN_CONFIG.defaultHashtags) {
  const content = quote.content || ''
  const author = quote.author || quote.books?.author || 'Unknown Author'
  const bookTitle = quote.book_title || quote.books?.title || 'Unknown Book'

  const parts = [
    `"${content}"`,
    '',
    `— ${author}, ${bookTitle}`,
    '',
    hashtags,
    '',
    `Save this quote and discover more literary inspiration at ${PIN_CONFIG.baseUrl}`
  ]

  const description = parts.join('\n')

  // Truncate if too long
  if (description.length > PIN_CONFIG.maxDescriptionLength) {
    // Truncate the quote content to fit
    const overhead = description.length - content.length
    const maxContentLength = PIN_CONFIG.maxDescriptionLength - overhead - 3
    const truncatedContent = content.substring(0, maxContentLength) + '...'

    return [
      `"${truncatedContent}"`,
      '',
      `— ${author}, ${bookTitle}`,
      '',
      hashtags,
      '',
      `Save this quote and discover more literary inspiration at ${PIN_CONFIG.baseUrl}`
    ].join('\n')
  }

  return description
}

/**
 * Compose complete pin content for Pinterest API
 * @param {Object} quote - Quote object with id, content, author, book_title
 * @param {Object} config - Pinterest config with board_id, default_hashtags
 * @param {string} baseUrl - Base URL for the site (for image and link)
 * @returns {Object} Pinterest API pin payload
 */
export function composePinPayload(quote, config, baseUrl = PIN_CONFIG.baseUrl) {
  const hashtags = config?.default_hashtags || PIN_CONFIG.defaultHashtags
  const author = quote.author || quote.books?.author || 'Unknown Author'
  const bookTitle = quote.book_title || quote.books?.title || 'Unknown Book'

  return {
    board_id: config.board_id,
    title: composePinTitle(quote),
    description: composePinDescription(quote, hashtags),
    link: `${baseUrl}/q/${quote.id}`,
    alt_text: `Quote from "${bookTitle}" by ${author}`,
    media_source: {
      source_type: 'image_url',
      url: `${baseUrl}/api/og/pinterest?id=${quote.id}`
    }
  }
}

/**
 * Format Pinterest engagement stats for display
 * @param {Object} stats - Stats object with saves, closeups, clicks
 * @returns {string} Formatted stats string
 */
export function formatPinterestStats(stats) {
  if (!stats) return 'No stats available'

  const parts = []
  if (stats.saves > 0) parts.push(`${stats.saves} saves`)
  if (stats.closeups > 0) parts.push(`${stats.closeups} views`)
  if (stats.clicks > 0) parts.push(`${stats.clicks} clicks`)

  return parts.length > 0 ? parts.join(', ') : 'No engagement yet'
}

/**
 * Check if Pinterest tokens are expired or expiring soon
 * @param {string|Date} expiresAt - Token expiration timestamp
 * @param {number} bufferMinutes - Minutes before expiry to consider "expiring" (default: 60)
 * @returns {boolean} True if expired or expiring soon
 */
export function isTokenExpiring(expiresAt, bufferMinutes = 60) {
  const expiryDate = new Date(expiresAt)
  const bufferMs = bufferMinutes * 60 * 1000
  return expiryDate.getTime() < Date.now() + bufferMs
}

/**
 * Refresh Pinterest access token using refresh token
 * @param {string} refreshToken - The refresh token
 * @param {string} clientId - Pinterest client ID
 * @param {string} clientSecret - Pinterest client secret
 * @returns {Promise<Object>} New token data
 */
export async function refreshPinterestToken(refreshToken, clientId, clientSecret) {
  const response = await fetch('https://api.pinterest.com/v5/oauth/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': 'Basic ' + Buffer.from(`${clientId}:${clientSecret}`).toString('base64'),
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      continuous_refresh: 'true',
    }),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Token refresh failed: ${error}`)
  }

  return response.json()
}
