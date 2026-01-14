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
  const displayContent = quote.content.length > 220
    ? quote.content.substring(0, 217) + '...'
    : quote.content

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
 */
const EditorialStoryTemplate = forwardRef(({ book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }, ref) => (
  <ImageContainer
    ref={ref}
    width={STORY.width}
    height={STORY.height}
    padding={0}
    backgroundColor={isDark ? COLORS.bg.editorial.dark : COLORS.bg.editorial.light}
    fontFamily={fontFamily}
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
          thresholds={{ long: 150, medium: 80 }}
          sizes={{ long: 44, medium: 52, short: 60 }}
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
        <Branding text={brandingUrl} fontSize={24} isDark={isDark} letterSpacing="0.08em" style={{ marginTop: 40 }} />
      </div>
    </div>
  </ImageContainer>
))

EditorialStoryTemplate.displayName = 'EditorialStoryTemplate'

/**
 * Gradient Accent Card Template - Story Format
 */
const GradientStoryTemplate = forwardRef(({ book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }, ref) => (
  <ImageContainer
    ref={ref}
    width={STORY.width}
    height={STORY.height}
    padding={0}
    backgroundColor={isDark ? COLORS.bg.gradient.dark : COLORS.bg.gradient.light}
    fontFamily={fontFamily}
  >
    <GradientBar height={12} />

    <div style={{ flex: 1, padding: 80, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 60 }}>
      <QuoteText
        content={displayContent}
        thresholds={{ long: 150, medium: 80 }}
        sizes={{ long: 46, medium: 56, short: 64 }}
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

    <div style={{ padding: '40px 80px', display: 'flex', justifyContent: 'center' }}>
      <Branding text={brandingUrl} fontSize={28} letterSpacing="0.1em" style={{ fontWeight: 700, color: COLORS.brandAlways }} />
    </div>
  </ImageContainer>
))

GradientStoryTemplate.displayName = 'GradientStoryTemplate'

/**
 * Book-Centric Hero Template - Story Format
 */
const BookHeroStoryTemplate = forwardRef(({ book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }, ref) => (
  <ImageContainer
    ref={ref}
    width={STORY.width}
    height={STORY.height}
    padding={0}
    backgroundColor={isDark ? COLORS.bg.bookHero.dark : COLORS.bg.bookHero.light}
    fontFamily={fontFamily}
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
          thresholds={{ long: 150, medium: 80 }}
          sizes={{ long: 42, medium: 50, short: 58 }}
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
          style={{ color: isDark ? '#d4d4d8' : '#3f3f46' }}
        />
      </div>

      {/* Footer with branding and decorative line */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 20, paddingTop: 30 }}>
        <Branding text={brandingUrl} fontSize={24} letterSpacing="0.08em" style={{ color: COLORS.brandAlways }} />
        <Divider isDark={isDark} />
      </div>
    </div>
  </ImageContainer>
))

BookHeroStoryTemplate.displayName = 'BookHeroStoryTemplate'

export default ShareableQuoteImageStory
