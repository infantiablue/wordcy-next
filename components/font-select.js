'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useClickOutside } from '@/hooks/useClickOutside'
import { loadGoogleFont } from '@/lib/constants/fonts'

/**
 * Custom font selector dropdown that displays each font option in its actual font
 * @param {Array} fonts - Array of font objects with { name, value, category? } properties
 * @param {string} value - Currently selected font value
 * @param {Function} onChange - Callback when selection changes
 */
export function FontSelect({ fonts, value, onChange }) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef(null)

  const closeDropdown = useCallback(() => setIsOpen(false), [])
  useClickOutside(dropdownRef, closeDropdown, isOpen)

  // Load all fonts on mount using centralized loadGoogleFont
  useEffect(() => {
    fonts.forEach(font => {
      loadGoogleFont(font.value).catch(() => {
        // Font loading failed silently - fallback font will be used
      })
    })
  }, [fonts])

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  const selectedFont = fonts.find(f => f.value === value)
  // Get the correct fallback based on selected font's category
  const selectedFallback = selectedFont?.category === 'serif' ? 'Georgia, serif' : 'system-ui, sans-serif'

  return (
    <div ref={dropdownRef} className="relative">
      {/* Selected value button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md
                   bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                   focus:ring-2 focus:ring-amber-500 focus:border-amber-500
                   flex items-center justify-between text-left"
        style={{ fontFamily: `'${value}', ${selectedFallback}` }}
      >
        <span>{selectedFont?.name || value}</span>
        <svg
          className={`w-5 h-5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown options */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-700 border border-gray-300
                        dark:border-gray-600 rounded-md shadow-lg max-h-64 overflow-y-auto">
          {fonts.map((font) => {
            const fallback = font.category === 'serif' ? 'Georgia, serif' : 'system-ui, sans-serif'
            return (
              <button
                key={font.value}
                type="button"
                onClick={() => {
                  onChange(font.value)
                  setIsOpen(false)
                }}
                className={`w-full px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-600
                           text-gray-900 dark:text-white transition-colors
                           ${value === font.value ? 'bg-amber-100 dark:bg-amber-900/30' : ''}`}
                style={{ fontFamily: `'${font.value}', ${fallback}` }}
              >
                {font.name}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
