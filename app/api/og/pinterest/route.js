import { ImageResponse } from 'next/og'
import { createClient } from '@/lib/supabase/server'
import { getBookCoverUrl, isValidUUID } from '@/lib/utils'
import { fetchQuoteForOG } from '@/lib/queries/quotes'
import { loadGoogleFontForSatori } from '@/lib/utils/og-fonts'
import { getShareTemplate } from '@/lib/queries/config'
import { OGCoverFallback } from '@/lib/utils/og-components'
import {
  COLORS,
  COVER_SIZES,
  FONT_SIZES,
  DIMENSIONS,
  DEFAULT_BRANDING,
  VALID_FONTS,
  getFontSize,
  truncateContent,
  VIGNETTE_GRADIENT,
  TEMPLATE_BACKGROUNDS,
} from '@/lib/constants/share-image'
import { WORDCY_LOGO_SVG, LOGO_SIZE, LOGO_TEXT_GAP } from '@/lib/constants/branding-assets'

// Valid Pinterest shapes - maps to existing format dimensions
const VALID_SHAPES = ['square', 'landscape', 'portrait']

/**
 * Get the format key for Pinterest based on shape
 * Maps Pinterest shape names to existing format dimensions from share-image.js
 * @param {string} shape - 'square' | 'landscape' | 'portrait'
 * @returns {string} Format key for DIMENSIONS, COVER_SIZES, FONT_SIZES, CONTENT_LIMITS
 */
function getFormatFromShape(shape) {
  switch (shape) {
    case 'square': return 'square'       // 1080x1080 - Instagram square
    case 'landscape': return 'landscape' // 1200x675 - Twitter/Threads
    case 'portrait':
    default: return 'story'              // 1080x1920 - Instagram/TikTok Stories
  }
}

/**
 * Editorial Template - Pinterest Version
 * Features: Warm gradient background, 4-tier font sizing, logo branding
 * Adapts layout based on shape (portrait, square, landscape)
 */
function EditorialPinterestLayout({ quote, displayContent, coverUrl, shape = 'portrait', font = 'Merriweather' }) {
  const format = getFormatFromShape(shape)
  const cover = COVER_SIZES[format]?.editorial || COVER_SIZES.story.editorial
  const fontSizes = FONT_SIZES[format]?.editorial || FONT_SIZES.story.editorial
  const thresholds = FONT_SIZES[format]?.thresholds || FONT_SIZES.story.thresholds
  const bg = TEMPLATE_BACKGROUNDS.editorial.light
  // Use the actual font name - Satori will use the loaded Google Font
  const fontFamily = font

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: bg.backgroundColor,
        backgroundImage: bg.backgroundImage,
        backgroundSize: bg.backgroundSize,
        fontFamily,
        padding: 60,
      }}
    >
      {/* Book cover - centered at top */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 50 }}>
        {coverUrl ? (
          <img
            src={coverUrl}
            alt=""
            width={cover.width}
            height={cover.height}
            style={{
              objectFit: 'cover',
              borderRadius: 12,
              boxShadow: '0 12px 40px rgba(0,0,0,0.2)',
            }}
          />
        ) : (
          <OGCoverFallback width={cover.width} height={cover.height} withShadow />
        )}
      </div>

      {/* Quote - 4-tier sizing with semi-bold weight */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p
          style={{
            fontSize: getFontSize(displayContent, thresholds, fontSizes),
            fontWeight: 500,
            lineHeight: 1.55,
            color: COLORS.text.quote.light,
            fontStyle: 'italic',
            margin: 0,
            textAlign: 'center',
          }}
        >
          &ldquo;{displayContent}&rdquo;
        </p>
      </div>

      {/* Attribution with logo branding */}
      <div style={{
        borderTop: `1px solid ${COLORS.border.editorial.light}`,
        paddingTop: 30,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 8,
      }}>
        <p style={{ fontSize: 26, fontWeight: 600, color: COLORS.text.author.light, margin: 0 }}>
          {quote.books?.author || 'Unknown Author'}
        </p>
        <p style={{ fontSize: 22, color: COLORS.text.title.light, margin: 0, fontStyle: 'italic' }}>
          {quote.books?.title || 'Unknown Book'}
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: LOGO_TEXT_GAP, marginTop: 16 }}>
          <img src={WORDCY_LOGO_SVG} alt="" width={LOGO_SIZE.large.width} height={LOGO_SIZE.large.height} />
          <p style={{ fontSize: 40, fontWeight: 600, color: COLORS.brand.light, margin: 0 }}>
            {DEFAULT_BRANDING}
          </p>
        </div>
      </div>

      {/* Gradient bottom border */}
      <div style={{ height: 6, background: COLORS.gradientBar, marginTop: 30, borderRadius: 3 }} />
    </div>
  )
}

/**
 * Gradient Template - Pinterest Version
 * Features: Vignette overlay, 4-tier font sizing, logo branding
 * Adapts layout based on shape
 * Note: Uses VIGNETTE_GRADIENT instead of TEMPLATE_BACKGROUNDS grid pattern
 * to achieve a different visual effect (radial darkening at edges vs grid lines)
 */
function GradientPinterestLayout({ quote, displayContent, coverUrl, shape = 'portrait', font = 'Merriweather' }) {
  const format = getFormatFromShape(shape)
  const cover = COVER_SIZES[format]?.gradient || COVER_SIZES.story.gradient
  const fontSizes = FONT_SIZES[format]?.gradient || FONT_SIZES.story.gradient
  const thresholds = FONT_SIZES[format]?.thresholds || FONT_SIZES.story.thresholds
  // Use the actual font name - Satori will use the loaded Google Font
  const fontFamily = font

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: COLORS.bg.gradient.light,
        fontFamily,
        position: 'relative',
      }}
    >
      {/* Vignette overlay for visual depth */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: VIGNETTE_GRADIENT.light,
      }} />

      {/* Gradient accent bar - top */}
      <div style={{ height: 10, background: COLORS.gradientBar, flexShrink: 0 }} />

      {/* Main content */}
      <div style={{ flex: 1, padding: 60, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 50, position: 'relative' }}>
        {/* Quote - 4-tier sizing with semi-bold weight */}
        <p
          style={{
            fontSize: getFontSize(displayContent, thresholds, fontSizes),
            fontWeight: 500,
            lineHeight: 1.5,
            color: COLORS.text.quote.light,
            fontStyle: 'italic',
            fontFamily,
            margin: 0,
            textAlign: 'center',
            maxWidth: 850,
          }}
        >
          &ldquo;{displayContent}&rdquo;
        </p>

        {/* Book cover */}
        <div style={{ display: 'flex' }}>
          {coverUrl ? (
            <img
              src={coverUrl}
              alt=""
              width={cover.width}
              height={cover.height}
              style={{
                objectFit: 'cover',
                borderRadius: 10,
                boxShadow: '0 8px 32px rgba(0,0,0,0.25)',
              }}
            />
          ) : (
            <OGCoverFallback width={cover.width} height={cover.height} borderRadius={10} fontSize={56} withShadow />
          )}
        </div>

        {/* Attribution */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <p style={{ fontSize: 28, fontWeight: 600, color: COLORS.text.author.light, margin: 0 }}>
            {quote.books?.author || 'Unknown Author'}
          </p>
          <p style={{ fontSize: 22, color: COLORS.text.title.light, margin: 0, fontStyle: 'italic' }}>
            {quote.books?.title || 'Unknown Book'}
          </p>
        </div>
      </div>

      {/* Footer with logo branding */}
      <div style={{ padding: '30px 60px', display: 'flex', justifyContent: 'center', position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: LOGO_TEXT_GAP }}>
          <img src={WORDCY_LOGO_SVG} alt="" width={LOGO_SIZE.large.width} height={LOGO_SIZE.large.height} />
          <p style={{ fontSize: 44, fontWeight: 700, color: COLORS.brandAlways, margin: 0, letterSpacing: '0.08em' }}>
            {DEFAULT_BRANDING}
          </p>
        </div>
      </div>

      {/* Gradient bottom border */}
      <div style={{ height: 8, background: COLORS.gradientBar, flexShrink: 0 }} />
    </div>
  )
}

/**
 * Book Hero Template - Pinterest Version
 * Features: Subtle amber glow background, 4-tier font sizing, logo branding
 * Large book cover as visual anchor
 */
function BookHeroPinterestLayout({ quote, displayContent, coverUrl, shape = 'portrait', font = 'Merriweather' }) {
  const format = getFormatFromShape(shape)
  const cover = COVER_SIZES[format]?.bookHero || COVER_SIZES.story.bookHero
  const fontSizes = FONT_SIZES[format]?.bookHero || FONT_SIZES.story.bookHero
  const thresholds = FONT_SIZES[format]?.thresholds || FONT_SIZES.story.thresholds
  const bg = TEMPLATE_BACKGROUNDS.bookHero.light
  // Use the actual font name - Satori will use the loaded Google Font
  const fontFamily = font

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: bg.backgroundColor,
        backgroundImage: bg.backgroundImage,
        backgroundSize: bg.backgroundSize,
        fontFamily,
        padding: 60,
      }}
    >
      {/* Large book cover - hero element */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 40 }}>
        {coverUrl ? (
          <img
            src={coverUrl}
            alt=""
            width={cover.width}
            height={cover.height}
            style={{
              objectFit: 'cover',
              borderRadius: 14,
              boxShadow: '0 16px 60px rgba(0,0,0,0.25)',
            }}
          />
        ) : (
          <OGCoverFallback width={cover.width} height={cover.height} borderRadius={14} fontSize={80} withShadow />
        )}
      </div>

      {/* Quote - 4-tier sizing */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p
          style={{
            fontSize: getFontSize(displayContent, thresholds, fontSizes),
            fontWeight: 400,
            lineHeight: 1.6,
            color: COLORS.text.quote.light,
            fontStyle: 'italic',
            margin: 0,
            textAlign: 'center',
            paddingLeft: 20,
            paddingRight: 20,
          }}
        >
          &ldquo;{displayContent}&rdquo;
        </p>
      </div>

      {/* Attribution */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, marginTop: 20 }}>
        <p style={{ fontSize: 28, fontWeight: 600, color: COLORS.text.author.light, margin: 0 }}>
          — {quote.books?.author || 'Unknown Author'}
        </p>
        <p style={{ fontSize: 22, color: COLORS.text.title.light, margin: 0, fontStyle: 'italic' }}>
          {quote.books?.title || 'Unknown Book'}
        </p>
      </div>

      {/* Footer with logo branding */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 30 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: LOGO_TEXT_GAP }}>
          <img src={WORDCY_LOGO_SVG} alt="" width={LOGO_SIZE.large.width} height={LOGO_SIZE.large.height} />
          <p style={{ fontSize: 40, fontWeight: 600, color: COLORS.brandAlways, margin: 0 }}>
            {DEFAULT_BRANDING}
          </p>
        </div>
        <div style={{ flex: 1, height: 1, backgroundColor: COLORS.border.bookHero.light }} />
      </div>

      {/* Gradient bottom border */}
      <div style={{ height: 6, background: COLORS.gradientBar, marginTop: 20, borderRadius: 3 }} />
    </div>
  )
}

/**
 * Get Pinterest layout component based on template
 */
function getPinterestLayout(template, props) {
  switch (template) {
    case 'gradient':
      return <GradientPinterestLayout {...props} />
    case 'book-hero':
      return <BookHeroPinterestLayout {...props} />
    case 'editorial':
    default:
      return <EditorialPinterestLayout {...props} />
  }
}

/**
 * Dynamic Pinterest image generation for quote sharing
 * Supports multiple shapes: portrait (9:16), square (1:1), landscape (16:9)
 * Uses template from app_config for consistent branding
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const templateOverride = searchParams.get('template') // Allow template override for testing
    const shapeParam = searchParams.get('shape') // 'square', 'landscape', or 'portrait'
    const fontParam = searchParams.get('font') // 'serif' or 'sans-serif'

    // Validate UUID format
    if (!id || !isValidUUID(id)) {
      return new Response('Invalid quote ID', { status: 400 })
    }

    // Validate and default shape
    const shape = VALID_SHAPES.includes(shapeParam) ? shapeParam : 'portrait'
    const format = getFormatFromShape(shape)

    // Validate and default font (uses Google Font names from profile settings)
    const font = VALID_FONTS.includes(fontParam) ? fontParam : 'Merriweather'

    const supabase = await createClient()
    const [quote, defaultTemplate, fontData] = await Promise.all([
      fetchQuoteForOG(supabase, id),
      getShareTemplate(),
      loadGoogleFontForSatori(font).catch(err => {
        console.error('[Pinterest OG] Font load error:', err.message)
        return null
      })
    ])

    if (!quote || quote.redirect) {
      return new Response('Quote not found', { status: 404 })
    }

    const template = templateOverride || defaultTemplate
    const coverUrl = getBookCoverUrl(quote.books)
    const displayContent = truncateContent(quote.content, format)

    // Get dimensions for the selected shape/format
    const dimensions = DIMENSIONS[format] || DIMENSIONS.story

    const layoutProps = { quote, displayContent, coverUrl, shape, font }

    // Build fonts array for Satori (Google Fonts loaded as ArrayBuffer)
    const fonts = fontData ? [
      { name: font, data: fontData, style: 'normal', weight: 400 },
    ] : []

    // Try to generate image with cover, fallback to no-cover version on error
    try {
      return new ImageResponse(
        getPinterestLayout(template, layoutProps),
        {
          width: dimensions.width,
          height: dimensions.height,
          fonts,
          headers: {
            'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
          },
        }
      )
    } catch (renderError) {
      // If rendering with cover fails (e.g., image fetch timeout), try without cover
      console.error('Pinterest image render error (trying fallback):', renderError.message)
      return new ImageResponse(
        getPinterestLayout(template, { ...layoutProps, coverUrl: null }),
        {
          width: dimensions.width,
          height: dimensions.height,
          fonts,
          headers: {
            'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
          },
        }
      )
    }
  } catch (error) {
    console.error('Pinterest OG endpoint error:', error.message)
    return new Response('Error generating image', { status: 500 })
  }
}
