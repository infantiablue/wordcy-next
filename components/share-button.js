'use client'

import { useState, useRef, useEffect } from 'react'
import ShareableQuoteImage from './shareable-quote-image'
import { useShareQuote } from '@/hooks/useShareQuote'

/**
 * Share button with dropdown for quote sharing to social platforms
 * Supports: Copy Link, X (Twitter), Threads, Download Image
 *
 * When quoteId is provided, shares via URL (wordcy.com/q/[id]) for rich previews
 * Falls back to image-based sharing when quoteId is not available
 */
export default function ShareButton({ quote, book, quoteId = null, size = 'md' }) {
  const [isOpen, setIsOpen] = useState(false)
  const [showSuccess, setShowSuccess] = useState(null)
  const dropdownRef = useRef(null)
  const {
    imageRef,
    isGenerating,
    downloadImage,
  } = useShareQuote()

  // Share URL for public quotes
  const shareUrl = quoteId ? `https://wordcy.com/q/${quoteId}` : null

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Copy link to clipboard
  const copyLink = async () => {
    if (!shareUrl) return false
    try {
      await navigator.clipboard.writeText(shareUrl)
      return true
    } catch {
      return false
    }
  }

  // Share to Twitter/X with URL
  const shareToTwitter = () => {
    const text = `"${quote.content.substring(0, 180)}${quote.content.length > 180 ? '...' : ''}"\n\n— ${book.author}, ${book.title}`

    if (shareUrl) {
      // Share with URL - Twitter will fetch OG image automatically
      const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`
      window.open(url, '_blank', 'width=550,height=420')
    } else {
      // Fallback: just share text
      const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text + '\n\nvia wordcy.com')}`
      window.open(url, '_blank', 'width=550,height=420')
    }
  }

  // Share to Threads (copy link and open Threads)
  const shareToThreads = async () => {
    if (shareUrl) {
      await navigator.clipboard.writeText(shareUrl)
    }
    window.open('https://www.threads.net/', '_blank')
  }

  const handleShare = async (platform) => {
    setIsOpen(false)

    if (platform === 'copy-link') {
      const success = await copyLink()
      setShowSuccess(success ? 'Link copied!' : 'Failed to copy')
    } else if (platform === 'twitter') {
      shareToTwitter()
      setShowSuccess('Opening X...')
    } else if (platform === 'threads') {
      await shareToThreads()
      setShowSuccess(shareUrl ? 'Link copied! Paste in Threads.' : 'Opening Threads...')
    } else if (platform === 'download') {
      await downloadImage(`${book.title.replace(/[^a-z0-9]/gi, '-')}-quote.png`)
      setShowSuccess('Image downloaded!')
    }

    // Clear success message after 3s
    setTimeout(() => setShowSuccess(null), 3000)
  }

  const sizeClasses = {
    sm: 'p-1.5',
    md: 'p-2',
    lg: 'p-2.5',
  }

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Hidden shareable image for html2canvas (used for download) */}
      <ShareableQuoteImage ref={imageRef} quote={quote} book={book} />

      {/* Share button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={isGenerating}
        className={`${sizeClasses[size]} rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-50`}
        title="Share quote"
        aria-label="Share quote"
      >
        {isGenerating ? (
          <svg className={`${iconSizes[size]} animate-spin text-gray-600 dark:text-gray-300`} fill="none" viewBox="0 0 24 24" role="status" aria-label="Generating image">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        ) : (
          <svg className={`${iconSizes[size]} text-gray-600 dark:text-gray-300`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
          </svg>
        )}
      </button>

      {/* Dropdown menu - opens upward to avoid overflow:hidden clipping */}
      {isOpen && (
        <div className="absolute right-0 bottom-full mb-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-1 z-50">
          {/* Copy Link - only shown for public quotes with ID */}
          {shareUrl && (
            <button
              onClick={() => handleShare('copy-link')}
              className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
              Copy Link
            </button>
          )}
          <button
            onClick={() => handleShare('twitter')}
            className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
            Share on X
          </button>
          <button
            onClick={() => handleShare('threads')}
            className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.96-.065-1.17.408-2.243 1.33-3.023.88-.744 2.084-1.158 3.39-1.165.928-.006 1.79.142 2.58.378.04-.64.024-1.263-.056-1.856l2.07-.341c.143.865.168 1.768.071 2.69 1.092.574 1.913 1.312 2.456 2.193.764 1.237.984 2.737.62 4.217-.494 2.01-1.681 3.625-3.428 4.665-1.643.978-3.678 1.478-6.05 1.478l-.053.002zm1.232-8.339c-.936-.006-1.753.193-2.295.56-.467.315-.69.729-.666 1.229.024.476.26.89.685 1.197.476.344 1.14.517 1.922.499 1.104-.043 1.965-.432 2.558-1.16.373-.459.63-1.022.787-1.692-.878-.41-1.896-.627-2.991-.633z"/>
            </svg>
            Share on Threads
          </button>
          <div className="border-t border-gray-200 dark:border-gray-700 my-1" />
          <button
            onClick={() => handleShare('download')}
            className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download Image
          </button>
        </div>
      )}

      {/* Success toast - appears above the button */}
      {showSuccess && (
        <div className="absolute right-0 bottom-full mb-2 px-3 py-2 bg-green-500 text-white text-sm rounded-lg shadow-lg whitespace-nowrap z-50" role="alert">
          {showSuccess}
        </div>
      )}
    </div>
  )
}
