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

// Dimensions: 1200x675px (16:9 optimal for Twitter/Threads)
const LANDSCAPE = { width: 1200, height: 675 }

/**
 * Shareable quote image component - renders off-screen for html2canvas capture
 * @param {Object} props
 * @param {Object} props.quote - Quote object with content
 * @param {Object} props.book - Book object with title, author, cover
 * @param {boolean} props.isDark - Dark mode flag
 * @param {string} props.template - Template name (editorial, gradient, book-hero)
 * @param {string} props.fontFamily - Font family for quote text
 * @param {string} props.brandingUrl - Branding URL to display (e.g., wordcy.com/u/username)
 */
const ShareableQuoteImage = forwardRef(({ quote, book, isDark = false, template = 'editorial', fontFamily, brandingUrl }, ref) => {
  const coverUrl = getBookCoverUrl(book)
  // Use centralized truncation with increased limit (500 chars for landscape)
  const displayContent = truncateContent(quote.content, 'landscape')

  const props = { book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }

  switch (template) {
    case 'gradient':
      return <GradientTemplate ref={ref} {...props} />
    case 'book-hero':
      return <BookHeroTemplate ref={ref} {...props} />
    case 'editorial':
    default:
      return <EditorialTemplate ref={ref} {...props} />
  }
})

ShareableQuoteImage.displayName = 'ShareableQuoteImage'

/**
 * Editorial Magazine Template - Kinfolk/Monocle aesthetic
 * Features: Warm gradient background, 4-tier font sizing, logo branding
 */
const EditorialTemplate = forwardRef(({ book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }, ref) => {
  const bg = isDark ? TEMPLATE_BACKGROUNDS.editorial.dark : TEMPLATE_BACKGROUNDS.editorial.light

  return (
    <ImageContainer
      ref={ref}
      width={LANDSCAPE.width}
      height={LANDSCAPE.height}
      padding={0}
      backgroundColor={bg.backgroundColor}
      fontFamily={fontFamily}
      style={{
        backgroundImage: bg.backgroundImage,
        backgroundSize: bg.backgroundSize,
      }}
    >
    {/* Main content */}
    <div style={{ flex: 1, display: 'flex', flexDirection: 'row', padding: '50px 60px' }}>
      {/* Left: Book cover */}
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-start', marginRight: 50, flexShrink: 0 }}>
        <BookCover
          coverUrl={coverUrl}
          book={book}
          width={200}
          height={300}
          isDark={isDark}
        />
      </div>

      {/* Right: Quote and attribution */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', paddingTop: 10, paddingBottom: 10 }}>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
          <QuoteText
            content={displayContent}
            thresholds={FONT_SIZES.landscape.thresholds}
            sizes={FONT_SIZES.landscape.editorial}
            fontWeight={500}
            isDark={isDark}
            fontFamily={fontFamily}
          />
        </div>

        <div style={{
          borderTop: `1px solid ${isDark ? COLORS.border.editorial.dark : COLORS.border.editorial.light}`,
          paddingTop: 24,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end'
        }}>
          <Attribution book={book} authorFontSize={22} titleFontSize={18} isDark={isDark} />
          <Branding text={brandingUrl} fontSize={18} isDark={isDark} logoSize="medium" />
        </div>
      </div>
    </div>
  </ImageContainer>
  )
})

EditorialTemplate.displayName = 'EditorialTemplate'

/**
 * Gradient Accent Card Template - Modern card with amber gradient
 * Features: Vignette overlay for depth, 4-tier font sizing, logo branding
 * Note: Uses VIGNETTE_GRADIENT instead of TEMPLATE_BACKGROUNDS grid pattern
 * to achieve a different visual effect (radial darkening at edges vs grid lines)
 */
const GradientTemplate = forwardRef(({ book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }, ref) => (
  <ImageContainer
    ref={ref}
    width={LANDSCAPE.width}
    height={LANDSCAPE.height}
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
    <GradientBar height={8} />

    <div style={{ flex: 1, padding: '50px 60px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative' }}>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingBottom: 20 }}>
        <QuoteText
          content={displayContent}
          thresholds={FONT_SIZES.landscape.thresholds}
          sizes={FONT_SIZES.landscape.gradient}
          fontWeight={500}
          isDark={isDark}
          centered
          fontFamily={fontFamily}
          style={{ maxWidth: 1000 }}
        />
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 24 }}>
          {/* Book cover */}
          <BookCover
            coverUrl={coverUrl}
            book={book}
            width={140}
            height={210}
            borderRadius={6}
            fontSize={36}
            isDark={isDark}
            shadow="0 4px 16px rgba(0,0,0,0.2)"
          />
          <Attribution
            book={book}
            authorFontSize={24}
            titleFontSize={18}
            isDark={isDark}
          />
        </div>
        <Branding text={brandingUrl} fontSize={20} letterSpacing="0.08em" logoSize="large" style={{ fontWeight: 700, color: COLORS.brandAlways }} />
      </div>
    </div>
  </ImageContainer>
))

GradientTemplate.displayName = 'GradientTemplate'

/**
 * Book-Centric Hero Template - Large book cover as visual anchor
 * Features: Subtle amber glow background, 4-tier font sizing, logo branding
 */
const BookHeroTemplate = forwardRef(({ book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }, ref) => {
  const bg = isDark ? TEMPLATE_BACKGROUNDS.bookHero.dark : TEMPLATE_BACKGROUNDS.bookHero.light

  return (
    <ImageContainer
      ref={ref}
      width={LANDSCAPE.width}
      height={LANDSCAPE.height}
      padding={0}
      backgroundColor={bg.backgroundColor}
      fontFamily={fontFamily}
      style={{
        backgroundImage: bg.backgroundImage,
        backgroundSize: bg.backgroundSize,
      }}
    >
    {/* Main content - fixed padding: 40px all sides minimum */}
    <div style={{ flex: 1, display: 'flex', gap: 50, alignItems: 'center', padding: '40px 50px 40px 50px' }}>
      {/* Book cover */}
      <div style={{ flexShrink: 0 }}>
        <BookCover
          coverUrl={coverUrl}
          book={book}
          width={260}
          height={390}
          borderRadius={10}
          fontSize={64}
          isDark={isDark}
          shadow={isDark ? '0 12px 40px rgba(0,0,0,0.5)' : '0 12px 40px rgba(0,0,0,0.2)'}
        />
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 30 }}>
        <div style={{ position: 'relative' }}>
          <DecorativeQuote isDark={isDark} fontSize={80} style={{ left: -20, top: -10 }} />
          <QuoteText
            content={displayContent}
            thresholds={FONT_SIZES.landscape.thresholds}
            sizes={FONT_SIZES.landscape.bookHero}
            fontWeight={400}
            isDark={isDark}
            fontFamily={fontFamily}
            style={{ paddingLeft: 30 }}
          />
        </div>

        <Attribution
          book={book}
          authorFontSize={24}
          titleFontSize={18}
          isDark={isDark}
          withDash
          style={{ paddingLeft: 30 }}
        />
      </div>
    </div>

    {/* Footer */}
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '0 50px 20px 50px' }}>
      <Branding text={brandingUrl} fontSize={18} logoSize="medium" style={{ color: COLORS.brandAlways }} />
      <Divider isDark={isDark} />
    </div>
  </ImageContainer>
  )
})

BookHeroTemplate.displayName = 'BookHeroTemplate'

export default ShareableQuoteImage
