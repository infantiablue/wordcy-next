'use client'

import { useRef, useCallback, useState } from 'react'
import html2canvas from 'html2canvas'
import { devError } from '@/lib/utils'

/**
 * Hook for generating shareable quote images
 * Used for "Download Image" functionality in ShareButton
 */
export function useShareQuote() {
  const imageRef = useRef(null)
  const [isGenerating, setIsGenerating] = useState(false)

  /**
   * Generate image from the ShareableQuoteImage component
   */
  const generateImage = useCallback(async () => {
    if (!imageRef.current) return null

    setIsGenerating(true)
    try {
      const canvas = await html2canvas(imageRef.current, {
        scale: 2, // Higher quality for retina displays
        useCORS: true, // Allow cross-origin images (book covers)
        allowTaint: false,
        backgroundColor: null,
        logging: false,
      })

      return canvas.toDataURL('image/png')
    } catch (error) {
      devError('Failed to generate image:', error)
      return null
    } finally {
      setIsGenerating(false)
    }
  }, [])

  /**
   * Download the generated image
   */
  const downloadImage = useCallback(async (filename = 'quote.png') => {
    const dataUrl = await generateImage()
    if (!dataUrl) return false

    const link = document.createElement('a')
    link.download = filename
    link.href = dataUrl
    link.click()
    return true
  }, [generateImage])

  return {
    imageRef,
    isGenerating,
    downloadImage,
  }
}
