'use client'

import { forwardRef } from 'react'
import { getFontFamilyCSS, DEFAULT_QUOTE_FONT } from '@/lib/constants/google-fonts'
import { COLORS as SHARED_COLORS, getFontSize } from '@/lib/constants/share-image'
import { WORDCY_LOGO_SVG, LOGO_SIZE, LOGO_TEXT_GAP } from '@/lib/constants/branding-assets'

/**
 * Shared primitive components for shareable quote images
 * Reduces duplication across landscape, square, and story formats
 */

// Re-export colors for backward compatibility
export const COLORS = SHARED_COLORS

/**
 * Book cover image with crossOrigin attribute for html2canvas
 */
export function BookCoverImage({ coverUrl, book, width, height, borderRadius = 8, shadow = '0 8px 24px rgba(0,0,0,0.15)' }) {
  return (
    <img
      src={coverUrl}
      alt={book.title}
      style={{
        width,
        height,
        objectFit: 'cover',
        borderRadius,
        boxShadow: shadow,
      }}
      crossOrigin="anonymous"
    />
  )
}

/**
 * Fallback placeholder when no book cover is available
 */
export function CoverFallback({ width, height, borderRadius = 8, fontSize = 48, isDark = false, shadow = null }) {
  return (
    <div style={{
      width,
      height,
      borderRadius,
      background: isDark
        ? 'linear-gradient(135deg, #374151 0%, #1f2937 100%)'
        : 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#fff',
      fontSize,
      boxShadow: shadow,
    }}>
      📖
    </div>
  )
}

/**
 * Book cover with automatic fallback handling
 */
export function BookCover({ coverUrl, book, width, height, borderRadius = 8, fontSize = 48, isDark = false, shadow = '0 8px 24px rgba(0,0,0,0.15)' }) {
  if (coverUrl) {
    return (
      <BookCoverImage
        coverUrl={coverUrl}
        book={book}
        width={width}
        height={height}
        borderRadius={borderRadius}
        shadow={shadow}
      />
    )
  }

  return (
    <CoverFallback
      width={width}
      height={height}
      borderRadius={borderRadius}
      fontSize={fontSize}
      isDark={isDark}
      shadow={shadow}
    />
  )
}

/**
 * Author and book title attribution block
 */
export function Attribution({
  book,
  authorFontSize = 22,
  titleFontSize = 18,
  isDark = false,
  withDash = false,
  centered = false,
  style = {},
}) {
  const alignStyle = centered ? { textAlign: 'center' } : {}

  return (
    <div style={{ ...alignStyle, ...style }}>
      <p style={{
        fontSize: authorFontSize,
        fontWeight: 600,
        color: isDark ? SHARED_COLORS.text.author.dark : SHARED_COLORS.text.author.light,
        margin: 0,
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}>
        {withDash ? `— ${book.author}` : book.author}
      </p>
      <p style={{
        fontSize: titleFontSize,
        color: isDark ? SHARED_COLORS.text.title.dark : SHARED_COLORS.text.title.light,
        margin: '6px 0 0 0',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontStyle: 'italic',
      }}>
        {book.title}
      </p>
    </div>
  )
}

/**
 * Branding with logo and text (user's public URL or wordcy.com)
 */
export function Branding({
  text = 'wordcy.com',
  fontSize = 18,
  isDark = false,
  letterSpacing = '0.05em',
  showLogo = true,
  logoSize = 'medium',
  style = {},
}) {
  const logoSizeValue = LOGO_SIZE[logoSize] || LOGO_SIZE.medium

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: LOGO_TEXT_GAP,
      ...style,
    }}>
      {showLogo && (
        <img
          src={WORDCY_LOGO_SVG}
          alt=""
          style={{
            width: logoSizeValue.width,
            height: logoSizeValue.height,
          }}
        />
      )}
      <p style={{
        fontSize,
        fontWeight: 600,
        color: isDark ? SHARED_COLORS.brand.dark : SHARED_COLORS.brand.light,
        margin: 0,
        fontFamily: 'system-ui, -apple-system, sans-serif',
        letterSpacing,
      }}>
        {text}
      </p>
    </div>
  )
}

/**
 * Quote text with smart font sizing based on content length (4-tier system)
 */
export function QuoteText({
  content,
  thresholds = { long: 200, medium: 120, short: 50 },
  sizes = { long: 26, medium: 30, short: 34, extraShort: 42 },
  fontWeight = 500,  // Semi-bold default for better readability
  isDark = false,
  centered = false,
  lineHeight = 1.55,
  fontFamily = DEFAULT_QUOTE_FONT,
  style = {},
}) {
  // Use centralized getFontSize for consistent 4-tier sizing
  const fontSize = getFontSize(content, thresholds, sizes)

  return (
    <p style={{
      fontSize,
      fontWeight,
      lineHeight,
      color: isDark ? SHARED_COLORS.text.quote.dark : SHARED_COLORS.text.quote.light,
      fontStyle: 'italic',
      margin: 0,
      letterSpacing: '-0.01em',
      textAlign: centered ? 'center' : 'left',
      fontFamily: getFontFamilyCSS(fontFamily),
      ...style,
    }}>
      &ldquo;{content}&rdquo;
    </p>
  )
}

/**
 * Decorative opening quote mark for book-hero template
 */
export function DecorativeQuote({ isDark = false, fontSize = 80, style = {} }) {
  return (
    <div style={{
      position: 'absolute',
      fontSize,
      color: isDark ? '#3f3f46' : '#e5e7eb',
      fontFamily: 'Georgia, serif',
      lineHeight: 1,
      ...style,
    }}>
      &ldquo;
    </div>
  )
}

/**
 * Gradient accent bar for gradient template
 */
export function GradientBar({ height = 8 }) {
  return (
    <div style={{
      height,
      background: 'linear-gradient(90deg, #d97706 0%, #f59e0b 50%, #fbbf24 100%)',
      flexShrink: 0,
    }} />
  )
}

/**
 * Horizontal divider line
 */
export function Divider({ isDark = false, style = {} }) {
  return (
    <div style={{
      flex: 1,
      height: 1,
      backgroundColor: isDark ? '#3f3f46' : '#e5e7eb',
      ...style,
    }} />
  )
}

/**
 * Base container for off-screen rendering
 * Supports ref forwarding for html2canvas capture
 */
export const ImageContainer = forwardRef(function ImageContainer(
  { width, height, padding, backgroundColor, fontFamily = DEFAULT_QUOTE_FONT, children, style = {} },
  ref
) {
  return (
    <div
      ref={ref}
      style={{
        width,
        height,
        padding,
        position: 'absolute',
        left: -9999,
        top: -9999,
        backgroundColor,
        display: 'flex',
        flexDirection: 'column',
        fontFamily: getFontFamilyCSS(fontFamily),
        ...style,
      }}
    >
      {children}
    </div>
  )
})

