import { ImageResponse } from 'next/og'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { getBookCoverUrl } from '@/lib/utils'
import { fetchQuoteForOG } from '@/lib/queries/quotes'
import {
  COLORS,
  COVER_SIZES,
  FONT_SIZES,
  DIMENSIONS,
  DEFAULT_BRANDING,
  VALID_FONTS,
  IMAGE_FONTS,
  getGoogleFontUrlName,
  getFontSize,
  truncateContent,
} from '@/lib/constants/share-image'

// UUID regex for validation
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Valid Pinterest shapes - maps to existing format dimensions
const VALID_SHAPES = ['square', 'landscape', 'portrait']

// In-memory font cache to avoid repeated Google Fonts API calls
const fontCache = new Map()

/**
 * Load Google Font for Satori with caching
 * Fetches font data as ArrayBuffer for server-side rendering
 * @param {string} fontName - Google Font name (e.g., 'Crimson Text')
 * @returns {Promise<ArrayBuffer>} Font data
 */
async function loadGoogleFontForSatori(fontName) {
  // Return cached font if available
  if (fontCache.has(fontName)) {
    return fontCache.get(fontName)
  }

  const urlFontName = getGoogleFontUrlName(fontName)
  // Request regular 400 weight italic for quotes
  const url = `https://fonts.googleapis.com/css2?family=${urlFontName}:ital,wght@0,400;0,600;1,400&display=swap`

  const css = await (await fetch(url)).text()
  // Extract TTF/OTF font URL from CSS
  const resource = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)

  if (resource) {
    const fontUrl = resource[1]
    const response = await fetch(fontUrl)
    if (response.ok) {
      const fontData = await response.arrayBuffer()
      // Cache the font data for future requests
      fontCache.set(fontName, fontData)
      return fontData
    }
  }

  throw new Error(`Failed to load font: ${fontName}`)
}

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
 * Book cover fallback placeholder for Pinterest images
 * Note: Satori doesn't support emoji, using gradient-only fallback
 */
function PinterestCoverFallback({ width, height, borderRadius = 12, fontSize = 72 }) {
  return (
    <div
      style={{
        width,
        height,
        borderRadius,
        background: COLORS.coverFallback,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize,
        boxShadow: '0 12px 40px rgba(0,0,0,0.2)',
      }}
    >
      📖
    </div>
  )
}

/**
 * Editorial Template - Pinterest Version
 * Adapts layout based on shape (portrait, square, landscape)
 */
function EditorialPinterestLayout({ quote, displayContent, coverUrl, shape = 'portrait', font = 'Merriweather' }) {
  const format = getFormatFromShape(shape)
  const cover = COVER_SIZES[format]?.editorial || COVER_SIZES.story.editorial
  const fontSizes = FONT_SIZES[format]?.editorial || FONT_SIZES.story.editorial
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
        backgroundColor: COLORS.bg.editorial.light,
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
          <PinterestCoverFallback width={cover.width} height={cover.height} />
        )}
      </div>

      {/* Quote - centered */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p
          style={{
            fontSize: getFontSize(displayContent, thresholds, fontSizes),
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

      {/* Attribution */}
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
        <p style={{ fontSize: 40, fontWeight: 600, color: COLORS.brand.light, margin: '16px 0 0 0' }}>
          {DEFAULT_BRANDING}
        </p>
      </div>

      {/* Gradient bottom border */}
      <div style={{ height: 6, background: COLORS.gradientBar, marginTop: 30, borderRadius: 3 }} />
    </div>
  )
}

/**
 * Gradient Template - Pinterest Version
 * Adapts layout based on shape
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
      }}
    >
      {/* Gradient accent bar - top */}
      <div style={{ height: 10, background: COLORS.gradientBar, flexShrink: 0 }} />

      {/* Main content */}
      <div style={{ flex: 1, padding: 60, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 50 }}>
        {/* Quote */}
        <p
          style={{
            fontSize: getFontSize(displayContent, thresholds, fontSizes),
            lineHeight: 1.5,
            color: '#1a1a1a',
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
            <PinterestCoverFallback width={cover.width} height={cover.height} borderRadius={10} fontSize={56} />
          )}
        </div>

        {/* Attribution */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <p style={{ fontSize: 28, fontWeight: 600, color: '#222222', margin: 0 }}>
            {quote.books?.author || 'Unknown Author'}
          </p>
          <p style={{ fontSize: 22, color: '#555555', margin: 0, fontStyle: 'italic' }}>
            {quote.books?.title || 'Unknown Book'}
          </p>
        </div>
      </div>

      {/* Footer with branding */}
      <div style={{ padding: '30px 60px', display: 'flex', justifyContent: 'center' }}>
        <p style={{ fontSize: 44, fontWeight: 700, color: COLORS.brandAlways, margin: 0, letterSpacing: '0.08em' }}>
          {DEFAULT_BRANDING}
        </p>
      </div>

      {/* Gradient bottom border */}
      <div style={{ height: 8, background: COLORS.gradientBar, flexShrink: 0 }} />
    </div>
  )
}

/**
 * Book Hero Template - Pinterest Version
 * Large book cover as visual anchor
 */
function BookHeroPinterestLayout({ quote, displayContent, coverUrl, shape = 'portrait', font = 'Merriweather' }) {
  const format = getFormatFromShape(shape)
  const cover = COVER_SIZES[format]?.bookHero || COVER_SIZES.story.bookHero
  const fontSizes = FONT_SIZES[format]?.bookHero || FONT_SIZES.story.bookHero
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
        backgroundColor: COLORS.bg.bookHero.light,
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
          <PinterestCoverFallback width={cover.width} height={cover.height} borderRadius={14} fontSize={80} />
        )}
      </div>

      {/* Quote */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p
          style={{
            fontSize: getFontSize(displayContent, thresholds, fontSizes),
            lineHeight: 1.6,
            color: '#27272a',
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
        <p style={{ fontSize: 28, fontWeight: 600, color: '#3f3f46', margin: 0 }}>
          — {quote.books?.author || 'Unknown Author'}
        </p>
        <p style={{ fontSize: 22, color: '#71717a', margin: 0, fontStyle: 'italic' }}>
          {quote.books?.title || 'Unknown Book'}
        </p>
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 30 }}>
        <p style={{ fontSize: 40, fontWeight: 600, color: COLORS.brandAlways, margin: 0 }}>
          {DEFAULT_BRANDING}
        </p>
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
 * Fetch share template from app_config
 */
async function getShareTemplate() {
  try {
    const service = createServiceClient()
    const { data } = await service
      .from('app_config')
      .select('share_template')
      .limit(1)
      .single()
    return data?.share_template || 'editorial'
  } catch {
    return 'editorial'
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
    if (!id || !UUID_REGEX.test(id)) {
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
