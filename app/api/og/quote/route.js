import { ImageResponse } from 'next/og'
import { createClient } from '@/lib/supabase/server'
import { getBookCoverUrl, isValidUUID } from '@/lib/utils'
import { fetchQuoteForOG } from '@/lib/queries/quotes'
import { getShareTemplate } from '@/lib/queries/config'
import { OGCoverFallback } from '@/lib/utils/og-components'
import {
  COLORS,
  COVER_SIZES,
  FONT_SIZES,
  DIMENSIONS,
  DEFAULT_BRANDING,
  getFontSize,
  truncateContent,
  VIGNETTE_GRADIENT,
  TEMPLATE_BACKGROUNDS,
} from '@/lib/constants/share-image'
import { WORDCY_LOGO_SVG, LOGO_SIZE, LOGO_TEXT_GAP } from '@/lib/constants/branding-assets'

/**
 * Editorial Magazine Template - OG Image
 * Features: Warm gradient background, 4-tier font sizing, logo branding
 */
function EditorialOGLayout({ quote, displayContent, coverUrl }) {
  const cover = COVER_SIZES.landscape.editorial
  const fontSizes = FONT_SIZES.landscape.editorial
  const thresholds = FONT_SIZES.landscape.thresholds
  const bg = TEMPLATE_BACKGROUNDS.editorial.light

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
        fontFamily: 'Georgia, serif',
      }}
    >
      {/* Main content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'row', padding: '50px 60px 50px 60px' }}>
        {/* Left: Book cover */}
        <div style={{ display: 'flex', marginRight: 50 }}>
          {coverUrl ? (
            <img
              src={coverUrl}
              alt=""
              width={cover.width}
              height={cover.height}
              style={{
                objectFit: 'cover',
                borderRadius: 8,
              }}
            />
          ) : (
            <OGCoverFallback width={cover.width} height={cover.height} />
          )}
        </div>

        {/* Right: Quote and attribution */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', paddingTop: 10, paddingBottom: 10 }}>
          {/* Quote - 4-tier sizing with semi-bold weight */}
          <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
            <p
              style={{
                fontSize: getFontSize(displayContent, thresholds, fontSizes),
                fontWeight: 500,
                lineHeight: 1.55,
                color: COLORS.text.quote.light,
                fontStyle: 'italic',
                margin: 0,
              }}
            >
              &ldquo;{displayContent}&rdquo;
            </p>
          </div>

          {/* Attribution with logo branding */}
          <div style={{ borderTop: `1px solid ${COLORS.border.editorial.light}`, paddingTop: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <p style={{ fontSize: 22, fontWeight: 600, color: COLORS.text.author.light, margin: 0 }}>
                {quote.books?.author || 'Unknown Author'}
              </p>
              <p style={{ fontSize: 18, color: COLORS.text.title.light, margin: '6px 0 0 0', fontStyle: 'italic' }}>
                {quote.books?.title || 'Unknown Book'}
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: LOGO_TEXT_GAP }}>
              <img src={WORDCY_LOGO_SVG} alt="" width={LOGO_SIZE.medium.width} height={LOGO_SIZE.medium.height} />
              <p style={{ fontSize: 18, fontWeight: 600, color: COLORS.brand.light, margin: 0 }}>
                Save this quote · {DEFAULT_BRANDING}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Gradient bottom border */}
      <div style={{ height: 6, background: COLORS.gradientBar, flexShrink: 0 }} />
    </div>
  )
}

/**
 * Gradient Accent Card Template - OG Image
 * Features: Vignette overlay, 4-tier font sizing, logo branding
 * Note: Uses VIGNETTE_GRADIENT instead of TEMPLATE_BACKGROUNDS grid pattern
 * to achieve a different visual effect (radial darkening at edges vs grid lines)
 */
function GradientOGLayout({ quote, displayContent, coverUrl }) {
  const cover = COVER_SIZES.landscape.gradient
  const fontSizes = FONT_SIZES.landscape.gradient
  const thresholds = FONT_SIZES.landscape.thresholds

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: COLORS.bg.gradient.light,
        fontFamily: 'system-ui, sans-serif',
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
      <div style={{ height: 8, background: COLORS.gradientBar, flexShrink: 0 }} />

      {/* Main content */}
      <div style={{ flex: 1, padding: '50px 60px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative' }}>
        {/* Quote - 4-tier sizing with semi-bold weight */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingBottom: 20 }}>
          <p
            style={{
              fontSize: getFontSize(displayContent, thresholds, fontSizes),
              fontWeight: 500,
              lineHeight: 1.5,
              color: COLORS.text.quote.light,
              fontStyle: 'italic',
              fontFamily: 'Georgia, serif',
              margin: 0,
              textAlign: 'center',
              maxWidth: 1000,
            }}
          >
            &ldquo;{displayContent}&rdquo;
          </p>
        </div>

        {/* Bottom section with logo branding */}
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 24 }}>
            {/* Book cover */}
            {coverUrl ? (
              <img
                src={coverUrl}
                alt=""
                width={cover.width}
                height={cover.height}
                style={{
                  objectFit: 'cover',
                  borderRadius: 6,
                }}
              />
            ) : (
              <OGCoverFallback width={cover.width} height={cover.height} borderRadius={6} fontSize={42} />
            )}
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <p style={{ fontSize: 24, fontWeight: 600, color: COLORS.text.author.light, margin: 0 }}>
                {quote.books?.author || 'Unknown Author'}
              </p>
              <p style={{ fontSize: 18, color: COLORS.text.title.light, margin: '4px 0 0 0', fontStyle: 'italic' }}>
                {quote.books?.title || 'Unknown Book'}
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: LOGO_TEXT_GAP }}>
            <img src={WORDCY_LOGO_SVG} alt="" width={LOGO_SIZE.large.width} height={LOGO_SIZE.large.height} />
            <p style={{ fontSize: 20, fontWeight: 700, color: COLORS.brandAlways, margin: 0 }}>
              Save this quote · {DEFAULT_BRANDING}
            </p>
          </div>
        </div>
      </div>

      {/* Gradient bottom border */}
      <div style={{ height: 6, background: COLORS.gradientBar, flexShrink: 0 }} />
    </div>
  )
}

/**
 * Book-Centric Hero Template - OG Image
 * Features: Subtle amber glow background, 4-tier font sizing, logo branding
 */
function BookHeroOGLayout({ quote, displayContent, coverUrl }) {
  const cover = COVER_SIZES.landscape.bookHero
  const fontSizes = FONT_SIZES.landscape.bookHero
  const thresholds = FONT_SIZES.landscape.thresholds
  const bg = TEMPLATE_BACKGROUNDS.bookHero.light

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
        fontFamily: 'Georgia, serif',
      }}
    >
      {/* Main content - fixed padding: 40px all sides minimum */}
      <div style={{ flex: 1, display: 'flex', gap: 50, alignItems: 'center', padding: '40px 50px 40px 50px' }}>
        {/* Large book cover */}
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
              }}
            />
          ) : (
            <OGCoverFallback width={cover.width} height={cover.height} borderRadius={10} fontSize={72} />
          )}
        </div>

        {/* Quote and attribution */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 30 }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <p
              style={{
                fontSize: getFontSize(displayContent, thresholds, fontSizes),
                fontWeight: 400,
                lineHeight: 1.6,
                color: COLORS.text.quote.light,
                fontStyle: 'italic',
                margin: 0,
                paddingLeft: 30,
              }}
            >
              &ldquo;{displayContent}&rdquo;
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', paddingLeft: 30 }}>
            <p style={{ fontSize: 24, fontWeight: 600, color: COLORS.text.author.light, margin: 0 }}>
              — {quote.books?.author || 'Unknown Author'}
            </p>
            <p style={{ fontSize: 18, color: COLORS.text.title.light, margin: '8px 0 0 0', fontStyle: 'italic' }}>
              {quote.books?.title || 'Unknown Book'}
            </p>
          </div>
        </div>
      </div>

      {/* Footer with logo branding */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '0 50px 20px 50px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: LOGO_TEXT_GAP }}>
          <img src={WORDCY_LOGO_SVG} alt="" width={LOGO_SIZE.medium.width} height={LOGO_SIZE.medium.height} />
          <p style={{ fontSize: 18, fontWeight: 600, color: COLORS.brandAlways, margin: 0 }}>
            Save this quote · {DEFAULT_BRANDING}
          </p>
        </div>
        <div style={{ flex: 1, height: 1, backgroundColor: COLORS.border.bookHero.light }} />
      </div>

      {/* Gradient bottom border */}
      <div style={{ height: 6, background: COLORS.gradientBar, flexShrink: 0 }} />
    </div>
  )
}

/**
 * Get OG layout component based on template
 */
function getOGLayout(template, props) {
  switch (template) {
    case 'gradient':
      return <GradientOGLayout {...props} />
    case 'book-hero':
      return <BookHeroOGLayout {...props} />
    case 'editorial':
    default:
      return <EditorialOGLayout {...props} />
  }
}

/**
 * Dynamic OG image generation for quote sharing
 * Returns a 1200x675 PNG image with quote, book cover, and attribution
 * Uses template from app_config for consistent branding
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    // Validate UUID format
    if (!id || !isValidUUID(id)) {
      return new Response('Invalid quote ID', { status: 400 })
    }

    const supabase = await createClient()
    const [quote, template] = await Promise.all([
      fetchQuoteForOG(supabase, id),
      getShareTemplate()
    ])

    if (!quote || quote.redirect) {
      return new Response('Quote not found', { status: 404 })
    }

    const coverUrl = getBookCoverUrl(quote.books)
    const displayContent = truncateContent(quote.content, 'og')

    const layoutProps = { quote, displayContent, coverUrl }

    // Try to generate image with cover, fallback to no-cover version on error
    try {
      return new ImageResponse(
        getOGLayout(template, layoutProps),
        {
          width: DIMENSIONS.og.width,
          height: DIMENSIONS.og.height,
          headers: {
            'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
          },
        }
      )
    } catch (renderError) {
      // If rendering with cover fails (e.g., image fetch timeout), try without cover
      console.error('OG image render error (trying fallback):', renderError.message)
      return new ImageResponse(
        getOGLayout(template, { ...layoutProps, coverUrl: null }),
        {
          width: DIMENSIONS.og.width,
          height: DIMENSIONS.og.height,
          headers: {
            'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
          },
        }
      )
    }
  } catch (error) {
    console.error('OG endpoint error:', error.message)
    return new Response('Error generating image', { status: 500 })
  }
}
