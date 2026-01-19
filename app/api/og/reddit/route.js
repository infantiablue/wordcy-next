import { ImageResponse } from 'next/og'
import { createServiceClient } from '@/lib/supabase/service'
import { isValidUUID } from '@/lib/utils'
import { loadGoogleFontForSatori } from '@/lib/utils/og-fonts'
import { REDDIT_SIZES, getRedditDimensions, isValidRedditSize } from '@/lib/constants/reddit-image'

/**
 * Get font size based on content length and image size
 */
function getQuoteFontSize(content, size) {
  const length = content.length

  // Adjust font sizes based on image dimensions
  if (size === 'portrait') {
    if (length > 200) return 52
    if (length > 100) return 64
    return 80
  }

  if (size === 'square') {
    if (length > 200) return 40
    if (length > 100) return 52
    return 64
  }

  if (size === 'landscape-2x') {
    // 2x size needs larger fonts
    if (length > 200) return 88
    if (length > 100) return 112
    return 144
  }

  // Landscape (default)
  if (length > 200) return 44
  if (length > 100) return 56
  return 72
}

/**
 * Truncate content if too long
 */
function truncateContent(content, maxLength = 300) {
  if (content.length <= maxLength) return content
  return content.substring(0, maxLength - 3) + '...'
}

/**
 * Reddit Quote Layout - Unsplash background with centered quote
 */
function RedditQuoteLayout({ content, author, backgroundUrl, size }) {
  const fontSize = getQuoteFontSize(content, size)
  const authorFontSize = size === 'portrait' ? 32 : size === 'square' ? 28 : size === 'landscape-2x' ? 48 : 24

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        fontFamily: 'Merriweather',
      }}
    >
      {/* Background image */}
      <img
        src={backgroundUrl}
        alt=""
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
        }}
      />
      {/* Dark overlay for text readability */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: 'rgba(0, 0, 0, 0.45)',
        }}
      />

      {/* Centered quote */}
      <p
        style={{
          fontSize,
          lineHeight: 1.4,
          color: 'white',
          textAlign: 'center',
          fontStyle: 'italic',
          margin: 0,
          padding: size === 'portrait' ? '0 60px' : '0 80px',
          textShadow: '2px 2px 12px rgba(0,0,0,0.9)',
          zIndex: 1,
          maxWidth: '90%',
        }}
      >
        &ldquo;{content}&rdquo;
      </p>

      {/* Author attribution (optional) */}
      {author && (
        <p
          style={{
            fontSize: authorFontSize,
            color: 'rgba(255, 255, 255, 0.9)',
            marginTop: 24,
            textShadow: '1px 1px 8px rgba(0,0,0,0.8)',
            zIndex: 1,
            fontWeight: 600,
          }}
        >
          — {author}
        </p>
      )}

      {/* Bottom-right watermark */}
      <p
        style={{
          position: 'absolute',
          bottom: 24,
          right: 32,
          fontSize: 18,
          color: 'rgba(255, 255, 255, 0.6)',
          margin: 0,
          zIndex: 1,
        }}
      >
        wordcy.com
      </p>
    </div>
  )
}

/**
 * Fetch quote by ID
 */
async function fetchQuoteById(serviceClient, id) {
  const { data, error } = await serviceClient
    .from('quotes')
    .select('id, content, books(title, author)')
    .eq('id', id)
    .single()

  if (error) {
    console.error('Quote fetch error:', error)
    return null
  }

  return {
    id: data.id,
    content: data.content,
    author: data.books?.author || 'Unknown',
    book_title: data.books?.title || 'Unknown',
  }
}

/**
 * Fetch random quote
 */
async function fetchRandomQuote(serviceClient) {
  const { data, error } = await serviceClient
    .rpc('get_random_zen_quote', {
      p_source: 'explore',
      p_user_id: null,
    })
    .single()

  if (error) {
    console.error('Random quote fetch error:', error)
    return null
  }

  return {
    id: data.id,
    content: data.content,
    author: data.book_author || 'Unknown',
    book_title: data.book_title || 'Unknown',
  }
}

/**
 * GET /api/og/reddit
 * Generate a quote image for Reddit r/QuotesPorn
 *
 * Query params:
 * - id: Quote UUID (optional, fetches random if not provided)
 * - size: 'landscape' | 'square' | 'portrait' (default: landscape)
 * - includeAuthor: 'true' | 'false' (default: false)
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const sizeParam = searchParams.get('size') || 'landscape'
    const includeAuthor = searchParams.get('includeAuthor') === 'true'

    // Validate size
    const size = isValidRedditSize(sizeParam) ? sizeParam : 'landscape'
    const dimensions = getRedditDimensions(size)

    // Validate ID if provided
    if (id && !isValidUUID(id)) {
      return new Response('Invalid quote ID', { status: 400 })
    }

    const serviceClient = createServiceClient()

    // Fetch quote (by ID or random) and Unsplash image in parallel
    const [quote, unsplashResult, fontData] = await Promise.all([
      id ? fetchQuoteById(serviceClient, id) : fetchRandomQuote(serviceClient),
      fetchUnsplashImage(),
      loadGoogleFontForSatori('Merriweather').catch(() => null),
    ])

    if (!quote) {
      return new Response('Quote not found', { status: 404 })
    }

    if (!unsplashResult) {
      return new Response('Failed to fetch background image', { status: 500 })
    }

    const displayContent = truncateContent(quote.content)

    const fonts = fontData
      ? [{ name: 'Merriweather', data: fontData, style: 'italic', weight: 400 }]
      : []

    return new ImageResponse(
      <RedditQuoteLayout
        content={displayContent}
        author={includeAuthor ? quote.author : null}
        backgroundUrl={unsplashResult.url}
        size={size}
      />,
      {
        width: dimensions.width,
        height: dimensions.height,
        fonts,
        headers: {
          // Short cache to reduce Unsplash API calls while keeping images fresh
          'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
        },
      }
    )
  } catch (error) {
    console.error('Reddit OG endpoint error:', error.message)
    return new Response('Error generating image', { status: 500 })
  }
}

/**
 * Fetch a random landscape nature image from Unsplash
 */
async function fetchUnsplashImage() {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY
  if (!accessKey) {
    console.error('UNSPLASH_ACCESS_KEY not configured')
    return null
  }

  try {
    const response = await fetch(
      `https://api.unsplash.com/photos/random?client_id=${accessKey}&query=nature&orientation=landscape`,
      { next: { revalidate: 0 } }
    )

    if (!response.ok) {
      console.error('Unsplash API error:', response.status)
      return null
    }

    const photo = await response.json()
    return {
      url: photo.urls?.regular || photo.urls?.full,
      photographer: photo.user?.name || 'Unknown',
    }
  } catch (error) {
    console.error('Unsplash fetch error:', error)
    return null
  }
}
