'use client'

import { useRef, useCallback, useState } from 'react'
import { devError } from '@/lib/utils'
import { loadGoogleFont } from '@/lib/constants/google-fonts'

/**
 * Hook for generating shareable quote images
 * Supports multiple formats: landscape (16:9), square (1:1), story (9:16)
 */
export function useShareQuote() {
  const landscapeRef = useRef(null)
  const squareRef = useRef(null)
  const storyRef = useRef(null)
  const [isGenerating, setIsGenerating] = useState(false)

  /**
   * Load a Google Font dynamically before generating the image
   * This ensures the font is available for html2canvas to render
   * @param {string} fontName - The font name to load
   */
  const ensureFontLoaded = useCallback(async (fontName) => {
    if (!fontName) return

    try {
      await loadGoogleFont(fontName)
      // Brief delay (100ms) allows the browser's font subsystem to fully apply
      // the loaded font to DOM elements. Without this, html2canvas may capture
      // text before the font swap completes, resulting in fallback fonts in images.
      await new Promise(resolve => setTimeout(resolve, 100))
    } catch (error) {
      devError('Failed to load font:', fontName, error)
      // Continue anyway - will fall back to Georgia
    }
  }, [])

  /**
   * Generate image from a specific ref
   * @param {React.RefObject} ref - The ref to the image component
   */
  const generateImageFromRef = useCallback(async (ref) => {
    if (!ref?.current) return null

    try {
      // Dynamic import - only loads html2canvas when user clicks download
      // Saves ~44 KiB in main bundle (library loaded on-demand)
      const html2canvas = (await import('html2canvas')).default

      const canvas = await html2canvas(ref.current, {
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
    }
  }, [])

  /**
   * Download image in specified format
   * @param {string} format - 'landscape' | 'square' | 'story'
   * @param {string} filename - Filename for the download
   * @param {string} fontName - Font name to ensure is loaded before capture
   */
  const downloadImage = useCallback(async (format = 'landscape', filename = 'quote.png', fontName = null) => {
    setIsGenerating(true)

    try {
      // Ensure the font is loaded before capturing
      if (fontName) {
        await ensureFontLoaded(fontName)
      }

      let ref
      switch (format) {
        case 'square':
          ref = squareRef
          break
        case 'story':
          ref = storyRef
          break
        case 'landscape':
        default:
          ref = landscapeRef
      }

      const dataUrl = await generateImageFromRef(ref)
      if (!dataUrl) return false

      const link = document.createElement('a')
      link.download = filename
      link.href = dataUrl
      link.click()
      return true
    } finally {
      setIsGenerating(false)
    }
  }, [generateImageFromRef, ensureFontLoaded])

  // Legacy support: imageRef alias for landscape
  const imageRef = landscapeRef

  return {
    // Legacy support
    imageRef,
    // New format-specific refs
    landscapeRef,
    squareRef,
    storyRef,
    // State
    isGenerating,
    // Actions
    downloadImage,
  }
}
