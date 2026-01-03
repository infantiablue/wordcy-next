import { ImageResponse } from 'next/og'
import { createClient } from '@/lib/supabase/server'
import { getBookCoverUrl } from '@/lib/utils'

// UUID regex for validation
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Dynamic OG image generation for quote sharing
 * Returns a 1200x675 PNG image with quote, book cover, and attribution
 */
export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')

  // Validate UUID format
  if (!id || !UUID_REGEX.test(id)) {
    return new Response('Invalid quote ID', { status: 400 })
  }

  // Fetch quote data - try user quotes first, then crawled quotes
  const supabase = await createClient()

  // Try user quotes first
  const { data: userQuote } = await supabase
    .from('quotes')
    .select(`
      content,
      books (title, author, thumbnail_url, cover_url)
    `)
    .eq('id', id)
    .eq('is_public', true)
    .single()

  let quote = userQuote

  // If not found in user quotes, try crawled quotes
  if (!quote) {
    const { data: crawledQuote } = await supabase
      .from('crawled_quotes')
      .select('content, author, book_title, book_cover_url')
      .eq('id', id)
      .single()

    if (crawledQuote) {
      quote = {
        content: crawledQuote.content,
        books: {
          title: crawledQuote.book_title,
          author: crawledQuote.author,
          thumbnail_url: crawledQuote.book_cover_url,
          cover_url: crawledQuote.book_cover_url,
        }
      }
    }
  }

  if (!quote) {
    return new Response('Quote not found', { status: 404 })
  }

  const coverUrl = getBookCoverUrl(quote.books)
  const displayContent = quote.content.length > 280
    ? quote.content.substring(0, 277) + '...'
    : quote.content

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 60,
          backgroundColor: '#ffffff',
          fontFamily: 'Georgia, serif',
        }}
      >
        {/* Book cover */}
        <div style={{ display: 'flex' }}>
          {coverUrl ? (
            <img
              src={coverUrl}
              alt=""
              width={160}
              height={240}
              style={{
                objectFit: 'cover',
                borderRadius: 12,
              }}
            />
          ) : (
            <div
              style={{
                width: 160,
                height: 240,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 48,
              }}
            >
              📖
            </div>
          )}
        </div>

        {/* Quote */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', paddingTop: 40 }}>
          <p
            style={{
              fontSize: displayContent.length > 200 ? 28 : 36,
              lineHeight: 1.6,
              color: '#333333',
              fontStyle: 'italic',
              margin: 0,
            }}
          >
            &ldquo;{displayContent}&rdquo;
          </p>
        </div>

        {/* Attribution */}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <p style={{ fontSize: 32, fontWeight: 600, color: '#444444', margin: 0 }}>
              — {quote.books?.author || 'Unknown Author'}
            </p>
            <p style={{ fontSize: 28, color: '#666666', margin: '8px 0 0 0', fontStyle: 'italic' }}>
              {quote.books?.title || 'Unknown Book'}
            </p>
            <p style={{ fontSize: 22, fontWeight: 600, color: '#555555', margin: '24px 0 0 0' }}>
              wordcy.com
            </p>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 675,
      headers: {
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      },
    }
  )
}
