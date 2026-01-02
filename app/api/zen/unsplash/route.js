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

import { createClient } from "@/lib/supabase/server";

// Number of images to cache from Unsplash in each batch
const CACHE_SIZE = 24;

// How long cached images remain valid before refreshing
const CACHE_DURATION_HOURS = 24;

/**
 * Format photo data into a consistent response structure
 * Handles both cached (DB) and fresh (Unsplash API) photo formats
 *
 * @param {object} photo - Photo data from cache or Unsplash API
 * @param {boolean} cached - Whether this photo came from cache
 * @param {boolean} isFromDb - Whether photo uses DB column names (snake_case)
 * @returns {object} - Formatted photo response
 */
function formatPhotoResponse(photo, cached, isFromDb = false) {
	return {
		url: isFromDb ? photo.url : (photo.urls?.regular || photo.urls?.full),
		photographer: isFromDb ? photo.photographer : (photo.user?.name || "Unknown"),
		photographerUrl: isFromDb ? photo.photographer_url : (photo.user?.links?.html || "https://unsplash.com"),
		location: isFromDb ? photo.location : (photo.location?.title || photo.location?.name || ""),
		downloadUrl: isFromDb ? photo.download_url : photo.links?.download_location,
		cached,
	};
}

/**
 * GET /api/zen/unsplash
 * Returns a random nature image for Zen mode background
 *
 * Response includes `cached: true/false` to indicate if image came from cache
 */
export async function GET() {
	try {
		const supabase = await createClient();

		// Calculate the cutoff time - images older than this are considered expired
		const cutoffTime = new Date(Date.now() - CACHE_DURATION_HOURS * 60 * 60 * 1000).toISOString();

		// Query for valid (non-expired) cached images
		const { data: cachedImages, error: cacheError } = await supabase
			.from("unsplash_cache")
			.select("*")
			.gte("created_at", cutoffTime);

		// If we have valid cached images, return a random one
		// This is the fast path - no Unsplash API call needed
		if (!cacheError && cachedImages && cachedImages.length > 0) {
			const randomIndex = Math.floor(Math.random() * cachedImages.length);
			const photo = cachedImages[randomIndex];
			return Response.json(formatPhotoResponse(photo, true, true));
		}

		// Cache is expired or empty - refresh from Unsplash API
		// This fetches CACHE_SIZE new images in a single API call
		const refreshed = await refreshCache(supabase);

		if (refreshed && refreshed.length > 0) {
			// Return a random image from the freshly fetched batch
			const randomIndex = Math.floor(Math.random() * refreshed.length);
			const photo = refreshed[randomIndex];
			// refreshed entries use DB column names (snake_case)
			return Response.json(formatPhotoResponse(photo, false, true));
		}

		// Fallback: if cache refresh failed, fetch a single image directly
		// This ensures Zen mode still works even if caching has issues
		return fetchSingleImage();
	} catch (error) {
		console.error("Unsplash cache error:", error);
		return Response.json({ error: "Failed to fetch image" }, { status: 500 });
	}
}

/**
 * Refresh the image cache by fetching a new batch from Unsplash
 *
 * Steps:
 * 1. Delete all existing cache entries (they're expired)
 * 2. Fetch CACHE_SIZE new random images from Unsplash in one API call
 * 3. Insert them into the unsplash_cache table
 *
 * @param {object} supabase - Supabase client instance
 * @returns {Array|null} - Array of cached entries, or null if refresh failed
 */
async function refreshCache(supabase) {
	const accessKey = process.env.UNSPLASH_ACCESS_KEY;
	if (!accessKey) return null;

	try {
		// Clear old cache entries before inserting new ones
		// Using lt(created_at, now()) effectively deletes all rows
		const { error: deleteError } = await supabase
			.from("unsplash_cache")
			.delete()
			.lt("created_at", new Date().toISOString());

		// Log delete errors but continue - we can still insert new images
		if (deleteError) {
			console.error("Cache delete warning (continuing):", deleteError);
		}

		// Fetch multiple random images in a single Unsplash API call
		// The `count` parameter allows batch fetching (max 30 per request)
		const response = await fetch(
			`https://api.unsplash.com/photos/random?client_id=${accessKey}&query=nature&orientation=landscape&count=${CACHE_SIZE}`,
			{ next: { revalidate: 0 } } // Disable Next.js fetch cache - we want fresh images
		);

		if (!response.ok) {
			console.error("Unsplash API error:", response.status);
			return null;
		}

		const photos = await response.json();

		// Transform Unsplash response to our cache table schema
		const cacheEntries = photos.map((photo) => ({
			url: photo.urls?.regular || photo.urls?.full,
			photographer: photo.user?.name || "Unknown",
			photographer_url: photo.user?.links?.html || "https://unsplash.com",
			location: photo.location?.title || photo.location?.name || "",
			download_url: photo.links?.download_location || "",
		}));

		// Store in Supabase for future requests
		const { error: insertError } = await supabase.from("unsplash_cache").insert(cacheEntries);

		if (insertError) {
			console.error("Failed to insert cache:", insertError);
			return null;
		}

		return cacheEntries;
	} catch (error) {
		console.error("Failed to refresh Unsplash cache:", error);
		return null;
	}
}

/**
 * Fallback: fetch a single image directly from Unsplash
 *
 * Used when cache operations fail to ensure Zen mode still works.
 * This bypasses caching entirely - less efficient but more reliable.
 *
 * @returns {Response} - JSON response with image data
 */
async function fetchSingleImage() {
	const accessKey = process.env.UNSPLASH_ACCESS_KEY;
	if (!accessKey) {
		return Response.json({ error: "Unsplash API key not configured" }, { status: 500 });
	}

	try {
		const response = await fetch(
			`https://api.unsplash.com/photos/random?client_id=${accessKey}&query=nature&orientation=landscape`,
			{ next: { revalidate: 0 } }
		);

		if (!response.ok) {
			return Response.json({ error: "Unsplash API error" }, { status: 500 });
		}

		const photo = await response.json();
		// Fresh Unsplash API response uses camelCase/nested structure
		return Response.json(formatPhotoResponse(photo, false, false));
	} catch (error) {
		console.error("Unsplash single fetch error:", error);
		return Response.json({ error: "Failed to fetch image" }, { status: 500 });
	}
}
