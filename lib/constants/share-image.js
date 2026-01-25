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
// Increased significantly to support longer quotes
export const CONTENT_LIMITS = {
  landscape: 500,
  square: 300,
  story: 400,
  og: 500,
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
// Format: { long: chars, medium: chars, short: chars } → { long: px, medium: px, short: px, extraShort: px }
// extraShort tier added for ~50 char quotes to display larger and more impactful
export const FONT_SIZES = {
  landscape: {
    thresholds: { long: 200, medium: 120, short: 50 },
    editorial: { long: 30, medium: 36, short: 42, extraShort: 56 },
    gradient: { long: 32, medium: 40, short: 48, extraShort: 60 },
    bookHero: { long: 28, medium: 34, short: 40, extraShort: 52 },
  },
  square: {
    thresholds: { long: 150, medium: 80, short: 40 },
    editorial: { long: 32, medium: 38, short: 44, extraShort: 56 },
    gradient: { long: 36, medium: 44, short: 52, extraShort: 64 },
    bookHero: { long: 30, medium: 36, short: 42, extraShort: 54 },
  },
  story: {
    thresholds: { long: 150, medium: 80, short: 40 },
    editorial: { long: 44, medium: 52, short: 60, extraShort: 72 },
    gradient: { long: 46, medium: 56, short: 64, extraShort: 76 },
    bookHero: { long: 42, medium: 50, short: 58, extraShort: 70 },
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
  // Text colors - higher contrast for better readability
  text: {
    quote: { light: '#111111', dark: '#f0f0f0' },
    author: { light: '#1a1a1a', dark: '#e5e5e5' },
    title: { light: '#4a4a4a', dark: '#b0b0b0' },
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

// CSS-based background designs that work in both html2canvas and Satori
// Signature grid pattern recreated with CSS gradients (matches /grid.svg + warm gradient overlay)

// Base grid line patterns (DRY) - matches 40px grid from /public/grid.svg
const GRID_OPACITY = {
  standard: 0.08,  // Default grid visibility
  subtle: 0.06,    // Slightly less visible
  faint: 0.04,     // Very subtle
  dark: 0.05,      // Dark mode standard
}

const createGridLines = (opacity) =>
  `linear-gradient(to right, rgba(148, 163, 184, ${opacity}) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, ${opacity}) 1px, transparent 1px)`

const GRID_SIZE = '40px 40px, 40px 40px'
const GRID_SIZE_WITH_OVERLAY = '40px 40px, 40px 40px, 100% 100%'

// Amber overlay gradients (matches layout.js warm gradient)
const AMBER_OVERLAY = {
  warm: 'linear-gradient(135deg, rgba(249, 250, 251, 1) 0%, rgba(255, 251, 235, 0.3) 50%, rgba(255, 237, 213, 0.2) 100%)',
  subtle: 'linear-gradient(135deg, rgba(255, 255, 255, 1) 0%, rgba(255, 251, 235, 0.2) 100%)',
}

export const TEMPLATE_BACKGROUNDS = {
  // Generic grid pattern for future use (e.g., new templates)
  grid: {
    light: {
      backgroundColor: '#faf8f5',
      backgroundImage: `${createGridLines(GRID_OPACITY.standard)}, ${AMBER_OVERLAY.warm}`,
      backgroundSize: GRID_SIZE_WITH_OVERLAY,
    },
    dark: {
      backgroundColor: '#18181b',
      backgroundImage: createGridLines(GRID_OPACITY.dark),
      backgroundSize: GRID_SIZE,
    },
  },
  // Editorial template - warm paper-like feel with grid
  editorial: {
    light: {
      backgroundColor: '#faf8f5',
      backgroundImage: `${createGridLines(GRID_OPACITY.standard)}, ${AMBER_OVERLAY.warm}`,
      backgroundSize: GRID_SIZE_WITH_OVERLAY,
    },
    dark: {
      backgroundColor: '#1a1a1e',
      backgroundImage: createGridLines(GRID_OPACITY.dark),
      backgroundSize: GRID_SIZE,
    },
  },
  // Book-Hero template - cleaner white with subtle grid
  bookHero: {
    light: {
      backgroundColor: '#ffffff',
      backgroundImage: `${createGridLines(GRID_OPACITY.subtle)}, ${AMBER_OVERLAY.subtle}`,
      backgroundSize: GRID_SIZE_WITH_OVERLAY,
    },
    dark: {
      backgroundColor: '#18181b',
      backgroundImage: createGridLines(GRID_OPACITY.faint),
      backgroundSize: GRID_SIZE,
    },
  },
}

// Vignette gradient for Gradient template (adds depth without obscuring text)
export const VIGNETTE_GRADIENT = {
  light: 'radial-gradient(ellipse at center, transparent 0%, rgba(253,251,247,0.5) 100%)',
  dark: 'radial-gradient(ellipse at center, transparent 0%, rgba(0,0,0,0.2) 100%)',
}

// Font families for image generation (Satori-compatible web-safe fonts)
// Maps to the same font categories used in user profile settings
// Note: Keep these simple - Satori has limited built-in fonts
export const FONT_FAMILIES = {
  'serif': 'Georgia, serif',
  'sans-serif': 'system-ui, sans-serif',
}

// Re-export IMAGE_FONTS from centralized fonts file
export { IMAGE_FONTS } from './fonts'

// Valid font values (for validation) - import from centralized source
import { IMAGE_FONTS as _IMAGE_FONTS } from './fonts'
export const VALID_FONTS = _IMAGE_FONTS.map(f => f.value)

/**
 * Get font name formatted for Google Fonts API URL
 * @param {string} fontName - The font name
 * @returns {string} URL-encoded font name
 */
export function getGoogleFontUrlName(fontName) {
  return fontName.replace(/ /g, '+')
}

/**
 * Get font size based on content length (4-tier system)
 * @param {string} content - The quote content
 * @param {object} thresholds - { long: number, medium: number, short?: number }
 * @param {object} sizes - { long: number, medium: number, short: number, extraShort?: number }
 * @returns {number} Font size in pixels
 */
export function getFontSize(content, thresholds, sizes) {
  const length = content.length
  if (length > thresholds.long) return sizes.long
  if (length > thresholds.medium) return sizes.medium
  // Check for short threshold (extraShort tier)
  if (thresholds.short && length > thresholds.short) return sizes.short
  // Return extraShort if available, otherwise fall back to short
  return sizes.extraShort || sizes.short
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
