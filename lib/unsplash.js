/**
 * Shared Unsplash utilities for fetching nature images
 *
 * Used by:
 * - /api/zen/unsplash - Zen mode backgrounds (with caching)
 * - /api/og/reddit - Reddit quote images (direct fetch)
 */

/**
 * Format photo data into a consistent response structure
 * Handles both cached (DB) and fresh (Unsplash API) photo formats
 *
 * @param {object} photo - Photo data from cache or Unsplash API
 * @param {boolean} cached - Whether this photo came from cache
 * @param {boolean} isFromDb - Whether photo uses DB column names (snake_case)
 * @returns {object} - Formatted photo response
 */
export function formatPhotoResponse(photo, cached, isFromDb = false) {
  return {
    url: isFromDb ? photo.url : (photo.urls?.regular || photo.urls?.full),
    photographer: isFromDb ? photo.photographer : (photo.user?.name || 'Unknown'),
    photographerUrl: isFromDb ? photo.photographer_url : (photo.user?.links?.html || 'https://unsplash.com'),
    location: isFromDb ? photo.location : (photo.location?.title || photo.location?.name || ''),
    downloadUrl: isFromDb ? photo.download_url : photo.links?.download_location,
    cached,
  }
}

/**
 * Fetch a single random nature image from Unsplash API
 * This is a direct fetch without caching - use for one-off image needs
 *
 * @param {object} options - Fetch options
 * @param {string} options.query - Search query (default: 'nature')
 * @param {string} options.orientation - Image orientation: 'landscape' | 'portrait' | 'squarish'
 * @returns {Promise<{url: string, photographer: string}|null>} - Image data or null on error
 */
export async function fetchUnsplashImage({ query = 'nature', orientation = 'landscape' } = {}) {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY
  if (!accessKey) {
    console.error('UNSPLASH_ACCESS_KEY not configured')
    return null
  }

  try {
    const response = await fetch(
      `https://api.unsplash.com/photos/random?client_id=${accessKey}&query=${encodeURIComponent(query)}&orientation=${orientation}`,
      { next: { revalidate: 0 } } // Disable Next.js fetch cache - we want fresh images
    )

    if (!response.ok) {
      console.error('Unsplash API error:', response.status)
      return null
    }

    const photo = await response.json()
    return {
      url: photo.urls?.regular || photo.urls?.full,
      photographer: photo.user?.name || 'Unknown',
      photographerUrl: photo.user?.links?.html || 'https://unsplash.com',
      location: photo.location?.title || photo.location?.name || '',
      downloadUrl: photo.links?.download_location,
    }
  } catch (error) {
    console.error('Unsplash fetch error:', error)
    return null
  }
}

/**
 * Fetch multiple random images from Unsplash API in a single call
 * Used for batch caching operations
 *
 * @param {object} options - Fetch options
 * @param {number} options.count - Number of images to fetch (max 30)
 * @param {string} options.query - Search query (default: 'nature')
 * @param {string} options.orientation - Image orientation
 * @returns {Promise<Array|null>} - Array of photo data or null on error
 */
export async function fetchUnsplashBatch({ count = 24, query = 'nature', orientation = 'landscape' } = {}) {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY
  if (!accessKey) {
    console.error('UNSPLASH_ACCESS_KEY not configured')
    return null
  }

  try {
    const response = await fetch(
      `https://api.unsplash.com/photos/random?client_id=${accessKey}&query=${encodeURIComponent(query)}&orientation=${orientation}&count=${count}`,
      { next: { revalidate: 0 } }
    )

    if (!response.ok) {
      console.error('Unsplash API error:', response.status)
      return null
    }

    const photos = await response.json()

    // Transform to cache-friendly format (snake_case for DB)
    return photos.map((photo) => ({
      url: photo.urls?.regular || photo.urls?.full,
      photographer: photo.user?.name || 'Unknown',
      photographer_url: photo.user?.links?.html || 'https://unsplash.com',
      location: photo.location?.title || photo.location?.name || '',
      download_url: photo.links?.download_location || '',
    }))
  } catch (error) {
    console.error('Unsplash batch fetch error:', error)
    return null
  }
}
