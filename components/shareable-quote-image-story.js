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

// Dimensions: 1080x1920px (9:16 optimal for Instagram/TikTok Stories)
const STORY = { width: 1080, height: 1920 }

/**
 * Shareable quote image component for Story format (vertical)
 * @param {Object} props
 * @param {Object} props.quote - Quote object with content
 * @param {Object} props.book - Book object with title, author, cover
 * @param {boolean} props.isDark - Dark mode flag
 * @param {string} props.template - Template name (editorial, gradient, book-hero)
 * @param {string} props.fontFamily - Font family for quote text
 * @param {string} props.brandingUrl - Branding URL to display (e.g., wordcy.com/u/username)
 */
const ShareableQuoteImageStory = forwardRef(({ quote, book, isDark = false, template = 'editorial', fontFamily, brandingUrl }, ref) => {
  const coverUrl = getBookCoverUrl(book)
  // Use centralized truncation with increased limit (400 chars for story)
  const displayContent = truncateContent(quote.content, 'story')

  const props = { book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }

  switch (template) {
    case 'gradient':
      return <GradientStoryTemplate ref={ref} {...props} />
    case 'book-hero':
      return <BookHeroStoryTemplate ref={ref} {...props} />
    case 'editorial':
    default:
      return <EditorialStoryTemplate ref={ref} {...props} />
  }
})

ShareableQuoteImageStory.displayName = 'ShareableQuoteImageStory'

/**
 * Editorial Magazine Template - Story Format
 * Features: Warm gradient background, 4-tier font sizing, logo branding
 */
const EditorialStoryTemplate = forwardRef(({ book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }, ref) => {
  const bg = isDark ? TEMPLATE_BACKGROUNDS.editorial.dark : TEMPLATE_BACKGROUNDS.editorial.light

  return (
    <ImageContainer
      ref={ref}
      width={STORY.width}
      height={STORY.height}
      padding={0}
      backgroundColor={bg.backgroundColor}
      fontFamily={fontFamily}
      style={{
        backgroundImage: bg.backgroundImage,
        backgroundSize: bg.backgroundSize,
      }}
    >
    {/* Main content */}
    <div style={{ flex: 1, padding: 80, display: 'flex', flexDirection: 'column' }}>
      {/* Book cover - centered at top - enlarged from 280×420 to 340×510 */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 60 }}>
        <BookCover
          coverUrl={coverUrl}
          book={book}
          width={340}
          height={510}
          borderRadius={12}
          fontSize={72}
          isDark={isDark}
          shadow="0 12px 40px rgba(0,0,0,0.2)"
        />
      </div>

      {/* Quote */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <QuoteText
          content={displayContent}
          thresholds={FONT_SIZES.story.thresholds}
          sizes={FONT_SIZES.story.editorial}
          fontWeight={500}
          isDark={isDark}
          centered
          lineHeight={1.5}
          fontFamily={fontFamily}
        />
      </div>

      {/* Attribution */}
      <div style={{
        borderTop: `1px solid ${isDark ? COLORS.border.editorial.dark : COLORS.border.editorial.light}`,
        paddingTop: 40,
        textAlign: 'center',
      }}>
        <Attribution
          book={book}
          authorFontSize={32}
          titleFontSize={26}
          isDark={isDark}
          centered
          style={{ marginBottom: 12 }}
        />
        <Branding text={brandingUrl} fontSize={24} isDark={isDark} letterSpacing="0.08em" logoSize="large" style={{ marginTop: 40, justifyContent: 'center' }} />
      </div>
    </div>
  </ImageContainer>
  )
})

EditorialStoryTemplate.displayName = 'EditorialStoryTemplate'

/**
 * Gradient Accent Card Template - Story Format
 * Features: Vignette overlay for depth, 4-tier font sizing, logo branding
 * Note: Uses VIGNETTE_GRADIENT instead of TEMPLATE_BACKGROUNDS grid pattern
 * to achieve a different visual effect (radial darkening at edges vs grid lines)
 */
const GradientStoryTemplate = forwardRef(({ book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }, ref) => (
  <ImageContainer
    ref={ref}
    width={STORY.width}
    height={STORY.height}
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

    <GradientBar height={12} />

    <div style={{ flex: 1, padding: 80, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 60, position: 'relative' }}>
      <QuoteText
        content={displayContent}
        thresholds={FONT_SIZES.story.thresholds}
        sizes={FONT_SIZES.story.gradient}
        fontWeight={500}
        isDark={isDark}
        centered
        lineHeight={1.45}
        fontFamily={fontFamily}
        style={{ maxWidth: 900 }}
      />

      {/* Book cover - enlarged from 200×300 to 260×390 */}
      <div style={{ marginTop: 20 }}>
        <BookCover
          coverUrl={coverUrl}
          book={book}
          width={260}
          height={390}
          borderRadius={10}
          fontSize={56}
          isDark={isDark}
          shadow="0 8px 32px rgba(0,0,0,0.25)"
        />
      </div>

      <Attribution
        book={book}
        authorFontSize={34}
        titleFontSize={26}
        isDark={isDark}
        centered
      />
    </div>

    <div style={{ padding: '40px 80px', display: 'flex', justifyContent: 'center', position: 'relative' }}>
      <Branding text={brandingUrl} fontSize={28} letterSpacing="0.1em" logoSize="large" style={{ fontWeight: 700, color: COLORS.brandAlways }} />
    </div>
  </ImageContainer>
))

GradientStoryTemplate.displayName = 'GradientStoryTemplate'

/**
 * Book-Centric Hero Template - Story Format
 * Features: Subtle amber glow background, 4-tier font sizing, logo branding
 */
const BookHeroStoryTemplate = forwardRef(({ book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }, ref) => {
  const bg = isDark ? TEMPLATE_BACKGROUNDS.bookHero.dark : TEMPLATE_BACKGROUNDS.bookHero.light

  return (
    <ImageContainer
      ref={ref}
      width={STORY.width}
      height={STORY.height}
      padding={0}
      backgroundColor={bg.backgroundColor}
      fontFamily={fontFamily}
      style={{
        backgroundImage: bg.backgroundImage,
        backgroundSize: bg.backgroundSize,
      }}
    >
    {/* Main content */}
    <div style={{ flex: 1, padding: 80, display: 'flex', flexDirection: 'column' }}>
      {/* Large book cover - hero element - enlarged from 340×510 to 400×600 */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 50 }}>
        <BookCover
          coverUrl={coverUrl}
          book={book}
          width={400}
          height={600}
          borderRadius={14}
          fontSize={80}
          isDark={isDark}
          shadow={isDark ? '0 16px 60px rgba(0,0,0,0.5)' : '0 16px 60px rgba(0,0,0,0.25)'}
        />
      </div>

      {/* Quote with decorative element */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', position: 'relative' }}>
        <DecorativeQuote isDark={isDark} fontSize={120} style={{ top: -20, left: 60 }} />
        <QuoteText
          content={displayContent}
          thresholds={FONT_SIZES.story.thresholds}
          sizes={FONT_SIZES.story.bookHero}
          fontWeight={400}
          isDark={isDark}
          centered
          fontFamily={fontFamily}
          style={{ paddingLeft: 40, paddingRight: 40 }}
        />
      </div>

      {/* Attribution */}
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        <Attribution
          book={book}
          authorFontSize={34}
          titleFontSize={26}
          isDark={isDark}
          withDash
          centered
        />
      </div>

      {/* Footer with branding and decorative line */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 20, paddingTop: 30 }}>
        <Branding text={brandingUrl} fontSize={24} letterSpacing="0.08em" logoSize="large" style={{ color: COLORS.brandAlways }} />
        <Divider isDark={isDark} />
      </div>
    </div>
  </ImageContainer>
  )
})

BookHeroStoryTemplate.displayName = 'BookHeroStoryTemplate'

export default ShareableQuoteImageStory
