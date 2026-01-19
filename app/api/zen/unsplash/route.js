/**
 * Zen Mode Unsplash Image API with Supabase Caching
 *
 * This API serves random nature images for Zen mode backgrounds.
 * To reduce Unsplash API usage, images are cached in Supabase.
 *
 * How it works:
 * 1. On first request (or after cache expires), fetch CACHE_SIZE images from Unsplash
 * 2. Store them in the `unsplash_cache` table
 * 3. For subsequent requests, return a random image from the cache
 * 4. Cache expires after CACHE_DURATION_HOURS, triggering a fresh batch fetch
 *
 * Benefits:
 * - Reduces Unsplash API calls from hundreds/day to ~24/day (one batch refresh)
 * - Each "Next Quote" in Zen mode gets a different random cached image
 * - Graceful fallback to direct fetch if cache operations fail
 */

import { createClient } from '@/lib/supabase/server'
import { formatPhotoResponse, fetchUnsplashImage, fetchUnsplashBatch } from '@/lib/unsplash'

// Number of images to cache from Unsplash in each batch
const CACHE_SIZE = 24

// How long cached images remain valid before refreshing
const CACHE_DURATION_HOURS = 24

/**
 * GET /api/zen/unsplash
 * Returns a random nature image for Zen mode background
 *
 * Response includes `cached: true/false` to indicate if image came from cache
 */
export async function GET() {
  try {
    const supabase = await createClient()

    // Calculate the cutoff time - images older than this are considered expired
    const cutoffTime = new Date(Date.now() - CACHE_DURATION_HOURS * 60 * 60 * 1000).toISOString()

    // Query for valid (non-expired) cached images
    const { data: cachedImages, error: cacheError } = await supabase
      .from('unsplash_cache')
      .select('*')
      .gte('created_at', cutoffTime)

    // If we have valid cached images, return a random one
    // This is the fast path - no Unsplash API call needed
    if (!cacheError && cachedImages && cachedImages.length > 0) {
      const randomIndex = Math.floor(Math.random() * cachedImages.length)
      const photo = cachedImages[randomIndex]
      return Response.json(formatPhotoResponse(photo, true, true))
    }

    // Cache is expired or empty - refresh from Unsplash API
    // This fetches CACHE_SIZE new images in a single API call
    const refreshed = await refreshCache(supabase)

    if (refreshed && refreshed.length > 0) {
      // Return a random image from the freshly fetched batch
      const randomIndex = Math.floor(Math.random() * refreshed.length)
      const photo = refreshed[randomIndex]
      // refreshed entries use DB column names (snake_case)
      return Response.json(formatPhotoResponse(photo, false, true))
    }

    // Fallback: if cache refresh failed, fetch a single image directly
    // This ensures Zen mode still works even if caching has issues
    return fetchSingleImageFallback()
  } catch (error) {
    console.error('Unsplash cache error:', error)
    return Response.json({ error: 'Failed to fetch image' }, { status: 500 })
  }
}

/**
 * Refresh the image cache by fetching a new batch from Unsplash
 * Uses shared fetchUnsplashBatch utility for the API call
 *
 * @param {object} supabase - Supabase client instance
 * @returns {Array|null} - Array of cached entries, or null if refresh failed
 */
async function refreshCache(supabase) {
  try {
    // Clear old cache entries before inserting new ones
    const { error: deleteError } = await supabase
      .from('unsplash_cache')
      .delete()
      .lt('created_at', new Date().toISOString())

    // Log delete errors but continue - we can still insert new images
    if (deleteError) {
      console.error('Cache delete warning (continuing):', deleteError)
    }

    // Use shared utility for batch fetch
    const cacheEntries = await fetchUnsplashBatch({ count: CACHE_SIZE })

    if (!cacheEntries) {
      return null
    }

    // Store in Supabase for future requests
    const { error: insertError } = await supabase.from('unsplash_cache').insert(cacheEntries)

    if (insertError) {
      console.error('Failed to insert cache:', insertError)
      return null
    }

    return cacheEntries
  } catch (error) {
    console.error('Failed to refresh Unsplash cache:', error)
    return null
  }
}

/**
 * Fallback: fetch a single image directly from Unsplash
 * Uses shared fetchUnsplashImage utility
 *
 * @returns {Response} - JSON response with image data
 */
async function fetchSingleImageFallback() {
  const photo = await fetchUnsplashImage()

  if (!photo) {
    return Response.json({ error: 'Failed to fetch image' }, { status: 500 })
  }

  return Response.json({
    ...photo,
    cached: false,
  })
}
