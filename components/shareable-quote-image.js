'use client'

import { forwardRef } from 'react'
import { getBookCoverUrl } from '@/lib/utils'

/**
 * Shareable quote image component - renders off-screen for html2canvas capture
 * Dimensions: 1200x675px (16:9 optimal for Twitter/Threads)
 */
const ShareableQuoteImage = forwardRef(({ quote, book, isDark = false }, ref) => {
  const coverUrl = getBookCoverUrl(book)

  // Truncate long quotes for readability
  const displayContent = quote.content.length > 280
    ? quote.content.substring(0, 277) + '...'
    : quote.content

  return (
    <div
      ref={ref}
      style={{
        width: 1200,
        height: 675,
        padding: 60,
        position: 'absolute',
        left: -9999,
        top: -9999,
        backgroundColor: isDark ? '#1a1a2e' : '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: 'Georgia, serif',
      }}
    >
      {/* Book cover - top left (enlarged) */}
      <div style={{ display: 'flex', alignItems: 'flex-start' }}>
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={book.title}
            style={{
              width: 160,
              height: 240,
              objectFit: 'cover',
              borderRadius: 12,
              boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
            }}
            crossOrigin="anonymous"
          />
        ) : (
          <div style={{
            width: 160,
            height: 240,
            borderRadius: 12,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontSize: 48,
          }}>
            📖
          </div>
        )}
      </div>

      {/* Quote content - center */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', paddingTop: 40 }}>
        <p style={{
          fontSize: displayContent.length > 200 ? 28 : 36,
          lineHeight: 1.6,
          color: isDark ? '#e0e0e0' : '#333333',
          fontStyle: 'italic',
          margin: 0,
          maxWidth: '100%',
        }}>
          &ldquo;{displayContent}&rdquo;
        </p>
      </div>

      {/* Attribution - bottom right (enlarged) */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
      }}>
        <div />
        <div style={{ textAlign: 'right' }}>
          <p style={{
            fontSize: 32,
            fontWeight: 600,
            color: isDark ? '#a0a0a0' : '#444444',
            margin: 0,
            fontFamily: 'system-ui, sans-serif',
          }}>
            — {book.author}
          </p>
          <p style={{
            fontSize: 28,
            color: isDark ? '#808080' : '#666666',
            margin: '8px 0 0 0',
            fontFamily: 'system-ui, sans-serif',
            fontStyle: 'italic',
          }}>
            {book.title}
          </p>
          <p style={{
            fontSize: 22,
            fontWeight: 600,
            color: isDark ? '#909090' : '#555555',
            margin: '24px 0 0 0',
            fontFamily: 'system-ui, sans-serif',
          }}>
            wordcy.com
          </p>
        </div>
      </div>
    </div>
  )
})

ShareableQuoteImage.displayName = 'ShareableQuoteImage'

export default ShareableQuoteImage
