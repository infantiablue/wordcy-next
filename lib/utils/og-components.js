/**
 * Shared React components for OG image generation
 * Used by /api/og/quote, /api/og/pinterest, and /api/og/reddit routes
 */

import { COLORS } from '@/lib/constants/share-image'

/**
 * Book cover fallback placeholder for OG images
 * Renders a gradient background with book emoji when cover image is unavailable
 * Note: Satori emoji support may vary - gradient provides visual fallback
 *
 * @param {Object} props
 * @param {number} props.width - Width in pixels
 * @param {number} props.height - Height in pixels
 * @param {number} props.borderRadius - Border radius in pixels (default: 8)
 * @param {number} props.fontSize - Emoji font size (default: 56)
 * @param {boolean} props.withShadow - Add box shadow for Pinterest style (default: false)
 */
export function OGCoverFallback({ width, height, borderRadius = 8, fontSize = 56, withShadow = false }) {
  const style = {
    width,
    height,
    borderRadius,
    background: COLORS.coverFallback,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize,
  }

  if (withShadow) {
    style.boxShadow = '0 12px 40px rgba(0,0,0,0.2)'
  }

  return (
    <div style={style}>
      📖
    </div>
  )
}
