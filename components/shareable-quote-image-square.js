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
  const displayContent = quote.content.length > 180
    ? quote.content.substring(0, 177) + '...'
    : quote.content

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
 */
const EditorialSquareTemplate = forwardRef(({ book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }, ref) => (
  <ImageContainer
    ref={ref}
    width={SQUARE.width}
    height={SQUARE.height}
    padding={0}
    backgroundColor={isDark ? COLORS.bg.editorial.dark : COLORS.bg.editorial.light}
    fontFamily={fontFamily}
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
            thresholds={{ long: 120, medium: 60 }}
            sizes={{ long: 32, medium: 38, short: 44 }}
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
        <Branding text={brandingUrl} fontSize={20} isDark={isDark} letterSpacing="0.06em" />
      </div>
    </div>
  </ImageContainer>
))

EditorialSquareTemplate.displayName = 'EditorialSquareTemplate'

/**
 * Gradient Accent Card Template - Square Format
 */
const GradientSquareTemplate = forwardRef(({ book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }, ref) => (
  <ImageContainer
    ref={ref}
    width={SQUARE.width}
    height={SQUARE.height}
    padding={0}
    backgroundColor={isDark ? COLORS.bg.gradient.dark : COLORS.bg.gradient.light}
    fontFamily={fontFamily}
  >
    {/* Gradient accent bar - top */}
    <GradientBar height={10} />

    <div style={{ flex: 1, padding: '50px 60px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 40 }}>
      <QuoteText
        content={displayContent}
        thresholds={{ long: 120, medium: 60 }}
        sizes={{ long: 36, medium: 44, short: 52 }}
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

    <div style={{ padding: '30px 60px', display: 'flex', justifyContent: 'center' }}>
      <Branding text={brandingUrl} fontSize={24} letterSpacing="0.1em" style={{ fontWeight: 700, color: COLORS.brandAlways }} />
    </div>
  </ImageContainer>
))

GradientSquareTemplate.displayName = 'GradientSquareTemplate'

/**
 * Book-Centric Hero Template - Square Format
 */
const BookHeroSquareTemplate = forwardRef(({ book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }, ref) => (
  <ImageContainer
    ref={ref}
    width={SQUARE.width}
    height={SQUARE.height}
    padding={60}
    backgroundColor={isDark ? COLORS.bg.bookHero.dark : COLORS.bg.bookHero.light}
    fontFamily={fontFamily}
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
            thresholds={{ long: 120, medium: 60 }}
            sizes={{ long: 30, medium: 36, short: 42 }}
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
          style={{ paddingLeft: 24, color: isDark ? '#d4d4d8' : '#3f3f46' }}
        />
      </div>
    </div>

    <div style={{ display: 'flex', alignItems: 'center', gap: 16, paddingTop: 20 }}>
      <Branding text={brandingUrl} fontSize={20} letterSpacing="0.06em" style={{ color: COLORS.brandAlways }} />
      <Divider isDark={isDark} />
    </div>
  </ImageContainer>
))

BookHeroSquareTemplate.displayName = 'BookHeroSquareTemplate'

export default ShareableQuoteImageSquare
