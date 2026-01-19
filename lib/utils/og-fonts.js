/**
 * Shared font loading utilities for OG image generation
 * Used by /api/og/reddit, /api/og/pinterest, and other OG routes
 */

import { getGoogleFontUrlName } from '@/lib/constants/share-image'

// In-memory font cache to avoid repeated Google Fonts API calls
const fontCache = new Map()

/**
 * Load Google Font for Satori with caching
 * Fetches font data as ArrayBuffer for server-side rendering
 * @param {string} fontName - Google Font name (e.g., 'Merriweather', 'Crimson Text')
 * @returns {Promise<ArrayBuffer>} Font data as ArrayBuffer
 * @throws {Error} If font cannot be loaded
 */
export async function loadGoogleFontForSatori(fontName) {
  // Return cached font if available
  if (fontCache.has(fontName)) {
    return fontCache.get(fontName)
  }

  const urlFontName = getGoogleFontUrlName(fontName)
  // Request regular 400 weight italic for quotes
  const url = `https://fonts.googleapis.com/css2?family=${urlFontName}:ital,wght@0,400;0,600;1,400&display=swap`

  const css = await (await fetch(url)).text()
  // Extract TTF/OTF font URL from CSS
  const resource = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)

  if (resource) {
    const fontUrl = resource[1]
    const response = await fetch(fontUrl)
    if (response.ok) {
      const fontData = await response.arrayBuffer()
      // Cache the font data for future requests
      fontCache.set(fontName, fontData)
      return fontData
    }
  }

  throw new Error(`Failed to load font: ${fontName}`)
}

/**
 * Clear font cache (useful for testing)
 */
export function clearFontCache() {
  fontCache.clear()
}
