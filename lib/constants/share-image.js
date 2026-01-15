/**
 * Shared constants for quote image generation
 * Used by both client-side components (html2canvas) and server-side OG images (Satori)
 *
 * Note: OG route uses Satori which has different JSX constraints than browser DOM,
 * so we share constants but not components.
 */

// Image dimensions for each format
export const DIMENSIONS = {
  landscape: { width: 1200, height: 675 },  // 16:9 - Twitter/Threads
  square: { width: 1080, height: 1080 },     // 1:1 - Instagram
  story: { width: 1080, height: 1920 },      // 9:16 - Instagram/TikTok Stories, Pinterest (via getFormatFromShape)
  og: { width: 1200, height: 675 },          // OG images (same as landscape)
}

// Content truncation thresholds per format (chars)
export const CONTENT_LIMITS = {
  landscape: 280,
  square: 180,
  story: 220,
  og: 280,
}

// Book cover sizes per format and template (width × height)
export const COVER_SIZES = {
  landscape: {
    editorial: { width: 200, height: 300 },
    gradient: { width: 140, height: 210 },
    bookHero: { width: 260, height: 390 },
  },
  square: {
    editorial: { width: 200, height: 300 },
    gradient: { width: 140, height: 210 },
    bookHero: { width: 280, height: 420 },
  },
  story: {
    editorial: { width: 340, height: 510 },
    gradient: { width: 260, height: 390 },
    bookHero: { width: 400, height: 600 },
  },
}

// Font size thresholds (content length breakpoints) and sizes
// Format: { long: chars, medium: chars } → { long: px, medium: px, short: px }
export const FONT_SIZES = {
  landscape: {
    thresholds: { long: 200, medium: 120 },
    editorial: { long: 30, medium: 36, short: 42 },
    gradient: { long: 32, medium: 40, short: 48 },
    bookHero: { long: 28, medium: 34, short: 40 },
  },
  square: {
    thresholds: { long: 150, medium: 80 },
    editorial: { long: 32, medium: 38, short: 44 },
    gradient: { long: 36, medium: 44, short: 52 },
    bookHero: { long: 30, medium: 36, short: 42 },
  },
  story: {
    thresholds: { long: 150, medium: 80 },
    editorial: { long: 44, medium: 52, short: 60 },
    gradient: { long: 46, medium: 56, short: 64 },
    bookHero: { long: 42, medium: 50, short: 58 },
  },
}

// Color palette - shared between client and OG
export const COLORS = {
  // Background colors per template
  bg: {
    editorial: { light: '#faf8f5', dark: '#1a1a1e' },
    gradient: { light: '#f5f5f7', dark: '#111113' },
    bookHero: { light: '#ffffff', dark: '#18181b' },
  },
  // Text colors
  text: {
    quote: { light: '#2d2d2d', dark: '#e5e5e5' },
    author: { light: '#333333', dark: '#d1d1d1' },
    title: { light: '#666666', dark: '#9a9a9a' },
  },
  // Border colors
  border: {
    editorial: { light: '#e5e0d8', dark: '#3a3a3e' },
    bookHero: { light: '#e5e7eb', dark: '#3f3f46' },
  },
  // Brand color (amber)
  brand: { light: '#b45309', dark: '#d97706' },
  brandAlways: '#d97706',
  // Gradient bar
  gradientBar: 'linear-gradient(90deg, #d97706 0%, #f59e0b 50%, #fbbf24 100%)',
  // Book cover fallback
  coverFallback: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
  coverFallbackDark: 'linear-gradient(135deg, #374151 0%, #1f2937 100%)',
}

// Default branding text
export const DEFAULT_BRANDING = 'wordcy.com'

// Font families for image generation (Satori-compatible web-safe fonts)
// Maps to the same font categories used in user profile settings
// Note: Keep these simple - Satori has limited built-in fonts
export const FONT_FAMILIES = {
  'serif': 'Georgia, serif',
  'sans-serif': 'system-ui, sans-serif',
}

// Available fonts for image generation (Google Fonts)
// These fonts are loaded dynamically for Satori (server-side OG images)
export const IMAGE_FONTS = [
  // Sans-serif fonts
  { name: 'Inter', value: 'Inter', category: 'sans-serif' },
  { name: 'Roboto', value: 'Roboto', category: 'sans-serif' },
  { name: 'Open Sans', value: 'Open Sans', category: 'sans-serif' },
  { name: 'Lato', value: 'Lato', category: 'sans-serif' },
  { name: 'Montserrat', value: 'Montserrat', category: 'sans-serif' },
  // Serif fonts
  { name: 'Merriweather', value: 'Merriweather', category: 'serif' },
  { name: 'Playfair Display', value: 'Playfair Display', category: 'serif' },
  { name: 'Lora', value: 'Lora', category: 'serif' },
  { name: 'Crimson Text', value: 'Crimson Text', category: 'serif' },
  { name: 'Libre Baskerville', value: 'Libre Baskerville', category: 'serif' },
]

// Valid font values (for validation)
export const VALID_FONTS = IMAGE_FONTS.map(f => f.value)

/**
 * Get font name formatted for Google Fonts API URL
 * @param {string} fontName - The font name
 * @returns {string} URL-encoded font name
 */
export function getGoogleFontUrlName(fontName) {
  return fontName.replace(/ /g, '+')
}

/**
 * Get font size based on content length
 * @param {string} content - The quote content
 * @param {object} thresholds - { long: number, medium: number }
 * @param {object} sizes - { long: number, medium: number, short: number }
 * @returns {number} Font size in pixels
 */
export function getFontSize(content, thresholds, sizes) {
  const length = content.length
  if (length > thresholds.long) return sizes.long
  if (length > thresholds.medium) return sizes.medium
  return sizes.short
}

/**
 * Truncate content to fit format
 * @param {string} content - The quote content
 * @param {string} format - 'landscape' | 'square' | 'story' | 'og'
 * @returns {string} Truncated content with ellipsis if needed
 */
export function truncateContent(content, format) {
  const limit = CONTENT_LIMITS[format] || CONTENT_LIMITS.landscape
  if (content.length <= limit) return content
  return content.substring(0, limit - 3) + '...'
}
