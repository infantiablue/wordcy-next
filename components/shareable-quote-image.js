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
  const displayContent = quote.content.length > 280
    ? quote.content.substring(0, 277) + '...'
    : quote.content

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
 */
const EditorialTemplate = forwardRef(({ book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }, ref) => (
  <ImageContainer
    ref={ref}
    width={LANDSCAPE.width}
    height={LANDSCAPE.height}
    padding={0}
    backgroundColor={isDark ? COLORS.bg.editorial.dark : COLORS.bg.editorial.light}
    fontFamily={fontFamily}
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
            thresholds={{ long: 200, medium: 120 }}
            sizes={{ long: 30, medium: 36, short: 42 }}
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
          <Branding text={brandingUrl} fontSize={18} isDark={isDark} />
        </div>
      </div>
    </div>
  </ImageContainer>
))

EditorialTemplate.displayName = 'EditorialTemplate'

/**
 * Gradient Accent Card Template - Modern card with amber gradient
 */
const GradientTemplate = forwardRef(({ book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }, ref) => (
  <ImageContainer
    ref={ref}
    width={LANDSCAPE.width}
    height={LANDSCAPE.height}
    padding={0}
    backgroundColor={isDark ? COLORS.bg.gradient.dark : COLORS.bg.gradient.light}
    fontFamily={fontFamily}
  >
    {/* Gradient accent bar - top */}
    <GradientBar height={8} />

    <div style={{ flex: 1, padding: '50px 60px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingBottom: 20 }}>
        <QuoteText
          content={displayContent}
          thresholds={{ long: 200, medium: 120 }}
          sizes={{ long: 32, medium: 40, short: 48 }}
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
            style={{ color: isDark ? '#e0e0e0' : '#222222' }}
          />
        </div>
        <Branding text={brandingUrl} fontSize={20} letterSpacing="0.08em" style={{ fontWeight: 700, color: COLORS.brandAlways }} />
      </div>
    </div>
  </ImageContainer>
))

GradientTemplate.displayName = 'GradientTemplate'

/**
 * Book-Centric Hero Template - Large book cover as visual anchor
 */
const BookHeroTemplate = forwardRef(({ book, coverUrl, displayContent, isDark, fontFamily, brandingUrl }, ref) => (
  <ImageContainer
    ref={ref}
    width={LANDSCAPE.width}
    height={LANDSCAPE.height}
    padding={0}
    backgroundColor={isDark ? COLORS.bg.bookHero.dark : COLORS.bg.bookHero.light}
    fontFamily={fontFamily}
  >
    {/* Main content */}
    <div style={{ flex: 1, display: 'flex', gap: 50, alignItems: 'center', padding: '40px 50px 30px 50px' }}>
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
            thresholds={{ long: 200, medium: 120 }}
            sizes={{ long: 28, medium: 34, short: 40 }}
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
          style={{ paddingLeft: 30, color: isDark ? '#d4d4d8' : '#3f3f46' }}
        />
      </div>
    </div>

    {/* Footer */}
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '0 50px 20px 50px' }}>
      <Branding text={brandingUrl} fontSize={18} style={{ color: COLORS.brandAlways }} />
      <Divider isDark={isDark} />
    </div>
  </ImageContainer>
))

BookHeroTemplate.displayName = 'BookHeroTemplate'

export default ShareableQuoteImage
