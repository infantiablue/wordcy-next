'use client'

import { forwardRef } from 'react'
import { getBookCoverUrl } from '@/lib/utils'
import {
  BookCover,
  Attribution,
  Branding,
  QuoteText,
  DecorativeQuote,
  GradientBar,
  Divider,
  ImageContainer,
  COLORS,
} from './share-image-primitives'
import {
  truncateContent,
  TEMPLATE_BACKGROUNDS,
  VIGNETTE_GRADIENT,
  FONT_SIZES,
} from '@/lib/constants/share-image'

// Dimensions: 1080x1080px (1:1 optimal for Instagram posts)
const SQUARE = { width: 1080, height: 1080 }

/**
 * Shareable quote image component for Square format
 * @param {Object} props
 * @param {Object} props.quote - Quote object with content
 * @param {Object} props.book - Book object with title, author, cover
 * @param {boolean} props.isDark - Dark mode flag
 * @param {string} props.template - Template name (editorial, gradient, book-hero)
 * @param {string} props.fontFamily - Font family for quote text
 * @param {string} props.brandingUrl - Branding URL to display (e.g., wordcy.com/u/username)
 */
const ShareableQuoteImageSquare = forwardRef(({ quote, book, isDark = false, template = 'editorial', fontFamily, brandingUrl }, ref) => {
  const coverUrl = getBookCoverUrl(book)
  // Use centralized truncation with increased limit (300 chars for square)
  const displayContent = truncateContent(quote.content, 'square')

  const props = { book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }

  switch (template) {
    case 'gradient':
      return <GradientSquareTemplate ref={ref} {...props} />
    case 'book-hero':
      return <BookHeroSquareTemplate ref={ref} {...props} />
    case 'editorial':
    default:
      return <EditorialSquareTemplate ref={ref} {...props} />
  }
})

ShareableQuoteImageSquare.displayName = 'ShareableQuoteImageSquare'

/**
 * Editorial Magazine Template - Square Format
 * Features: Warm gradient background, 4-tier font sizing, logo branding
 */
const EditorialSquareTemplate = forwardRef(({ book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }, ref) => {
  const bg = isDark ? TEMPLATE_BACKGROUNDS.editorial.dark : TEMPLATE_BACKGROUNDS.editorial.light

  return (
    <ImageContainer
      ref={ref}
      width={SQUARE.width}
      height={SQUARE.height}
      padding={0}
      backgroundColor={bg.backgroundColor}
      fontFamily={fontFamily}
      style={{
        backgroundImage: bg.backgroundImage,
        backgroundSize: bg.backgroundSize,
      }}
    >
    {/* Main content */}
    <div style={{ flex: 1, padding: '60px 70px', display: 'flex', flexDirection: 'column' }}>
      {/* Top row: Book cover + Quote */}
      <div style={{ flex: 1, display: 'flex', gap: 40, alignItems: 'flex-start' }}>
        {/* Book cover */}
        <div style={{ flexShrink: 0 }}>
          <BookCover
            coverUrl={coverUrl}
            book={book}
            width={200}
            height={300}
            borderRadius={10}
            fontSize={56}
            isDark={isDark}
            shadow="0 8px 28px rgba(0,0,0,0.18)"
          />
        </div>

        <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
          <QuoteText
            content={displayContent}
            thresholds={FONT_SIZES.square.thresholds}
            sizes={FONT_SIZES.square.editorial}
            fontWeight={500}
            isDark={isDark}
            lineHeight={1.5}
            fontFamily={fontFamily}
          />
        </div>
      </div>

      {/* Attribution */}
      <div style={{
        borderTop: `1px solid ${isDark ? COLORS.border.editorial.dark : COLORS.border.editorial.light}`,
        paddingTop: 30,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
      }}>
        <Attribution book={book} authorFontSize={26} titleFontSize={20} isDark={isDark} />
        <Branding text={brandingUrl} fontSize={20} isDark={isDark} letterSpacing="0.06em" logoSize="medium" />
      </div>
    </div>
  </ImageContainer>
  )
})

EditorialSquareTemplate.displayName = 'EditorialSquareTemplate'

/**
 * Gradient Accent Card Template - Square Format
 * Features: Vignette overlay for depth, 4-tier font sizing, logo branding
 * Note: Uses VIGNETTE_GRADIENT instead of TEMPLATE_BACKGROUNDS grid pattern
 * to achieve a different visual effect (radial darkening at edges vs grid lines)
 */
const GradientSquareTemplate = forwardRef(({ book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }, ref) => (
  <ImageContainer
    ref={ref}
    width={SQUARE.width}
    height={SQUARE.height}
    padding={0}
    backgroundColor={isDark ? COLORS.bg.gradient.dark : COLORS.bg.gradient.light}
    fontFamily={fontFamily}
    style={{ position: 'relative' }}
  >
    {/* Vignette overlay for visual depth */}
    <div style={{
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: isDark ? VIGNETTE_GRADIENT.dark : VIGNETTE_GRADIENT.light,
      pointerEvents: 'none',
    }} />

    {/* Gradient accent bar - top */}
    <GradientBar height={10} />

    <div style={{ flex: 1, padding: '50px 60px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 40, position: 'relative' }}>
      <QuoteText
        content={displayContent}
        thresholds={FONT_SIZES.square.thresholds}
        sizes={FONT_SIZES.square.gradient}
        fontWeight={500}
        isDark={isDark}
        centered
        lineHeight={1.45}
        fontFamily={fontFamily}
        style={{ maxWidth: 900 }}
      />

      <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginTop: 20 }}>
        {/* Book cover */}
        <BookCover
          coverUrl={coverUrl}
          book={book}
          width={140}
          height={210}
          borderRadius={8}
          fontSize={40}
          isDark={isDark}
          shadow="0 6px 24px rgba(0,0,0,0.2)"
        />
        <Attribution book={book} authorFontSize={26} titleFontSize={20} isDark={isDark} />
      </div>
    </div>

    <div style={{ padding: '30px 60px', display: 'flex', justifyContent: 'center', position: 'relative' }}>
      <Branding text={brandingUrl} fontSize={24} letterSpacing="0.1em" logoSize="large" style={{ fontWeight: 700, color: COLORS.brandAlways }} />
    </div>
  </ImageContainer>
))

GradientSquareTemplate.displayName = 'GradientSquareTemplate'

/**
 * Book-Centric Hero Template - Square Format
 * Features: Subtle amber glow background, 4-tier font sizing, logo branding
 */
const BookHeroSquareTemplate = forwardRef(({ book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }, ref) => {
  const bg = isDark ? TEMPLATE_BACKGROUNDS.bookHero.dark : TEMPLATE_BACKGROUNDS.bookHero.light

  return (
    <ImageContainer
      ref={ref}
      width={SQUARE.width}
      height={SQUARE.height}
      padding={60}
      backgroundColor={bg.backgroundColor}
      fontFamily={fontFamily}
      style={{
        backgroundImage: bg.backgroundImage,
        backgroundSize: bg.backgroundSize,
      }}
    >
    {/* Main content - horizontal layout */}
    <div style={{ flex: 1, display: 'flex', gap: 40, alignItems: 'center' }}>
      {/* Book cover - enlarged from 240×360 to 280×420 */}
      <div style={{ flexShrink: 0 }}>
        <BookCover
          coverUrl={coverUrl}
          book={book}
          width={280}
          height={420}
          borderRadius={12}
          fontSize={72}
          isDark={isDark}
          shadow={isDark ? '0 14px 50px rgba(0,0,0,0.5)' : '0 14px 50px rgba(0,0,0,0.2)'}
        />
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 30 }}>
        <div style={{ position: 'relative' }}>
          <DecorativeQuote isDark={isDark} fontSize={70} style={{ left: -15, top: -8 }} />
          <QuoteText
            content={displayContent}
            thresholds={FONT_SIZES.square.thresholds}
            sizes={FONT_SIZES.square.bookHero}
            fontWeight={400}
            isDark={isDark}
            fontFamily={fontFamily}
            style={{ paddingLeft: 24 }}
          />
        </div>

        <Attribution
          book={book}
          authorFontSize={26}
          titleFontSize={20}
          isDark={isDark}
          withDash
          style={{ paddingLeft: 24 }}
        />
      </div>
    </div>

    <div style={{ display: 'flex', alignItems: 'center', gap: 16, paddingTop: 20 }}>
      <Branding text={brandingUrl} fontSize={20} letterSpacing="0.06em" logoSize="medium" style={{ color: COLORS.brandAlways }} />
      <Divider isDark={isDark} />
    </div>
  </ImageContainer>
  )
})

BookHeroSquareTemplate.displayName = 'BookHeroSquareTemplate'

export default ShareableQuoteImageSquare
