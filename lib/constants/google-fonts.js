/**
 * Google Fonts configuration for quote image rendering
 * Maps font names to CSS font-family values with fallbacks
 */

export const GOOGLE_FONTS = [
  'Inter',
  'Crimson Text',
  'Merriweather',
  'Lora',
  'Playfair Display',
  'Source Serif Pro',
  'Libre Baskerville',
  'EB Garamond',
  'Roboto Slab',
  'PT Serif',
  'Noto Serif',
  'IBM Plex Serif',
  'Cormorant Garamond',
  'Spectral',
]

/**
 * Maps font names to CSS font-family values with appropriate fallbacks
 */
export const GOOGLE_FONT_CSS = {
  'Inter': "'Inter', system-ui, sans-serif",
  'Crimson Text': "'Crimson Text', Georgia, serif",
  'Merriweather': "'Merriweather', Georgia, serif",
  'Lora': "'Lora', Georgia, serif",
  'Playfair Display': "'Playfair Display', Georgia, serif",
  'Source Serif Pro': "'Source Serif Pro', Georgia, serif",
  'Libre Baskerville': "'Libre Baskerville', Georgia, serif",
  'EB Garamond': "'EB Garamond', Georgia, serif",
  'Roboto Slab': "'Roboto Slab', Georgia, serif",
  'PT Serif': "'PT Serif', Georgia, serif",
  'Noto Serif': "'Noto Serif', Georgia, serif",
  'IBM Plex Serif': "'IBM Plex Serif', Georgia, serif",
  'Cormorant Garamond': "'Cormorant Garamond', Georgia, serif",
  'Spectral': "'Spectral', Georgia, serif",
}

/**
 * Default font for quote images
 */
export const DEFAULT_QUOTE_FONT = 'Crimson Text'

/**
 * Get CSS font-family value for a font name
 * @param {string} fontName - The font name
 * @returns {string} CSS font-family value with fallbacks
 */
export function getFontFamilyCSS(fontName) {
  return GOOGLE_FONT_CSS[fontName] || GOOGLE_FONT_CSS[DEFAULT_QUOTE_FONT]
}

/**
 * Get Google Fonts URL for loading a specific font
 * @param {string} fontName - The font name
 * @returns {string} Google Fonts CSS URL
 */
export function getGoogleFontUrl(fontName) {
  const encodedName = fontName.replace(/ /g, '+')
  return `https://fonts.googleapis.com/css2?family=${encodedName}:ital,wght@0,400;0,600;1,400;1,600&display=swap`
}

/**
 * Dynamically load a Google Font into the document
 * @param {string} fontName - The font name to load
 * @returns {Promise<void>} Resolves when font is loaded
 */
export async function loadGoogleFont(fontName) {
  // Check if font is already loaded
  const existingLink = document.querySelector(`link[data-font="${fontName}"]`)
  if (existingLink) {
    return Promise.resolve()
  }

  return new Promise((resolve, reject) => {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = getGoogleFontUrl(fontName)
    link.setAttribute('data-font', fontName)
    link.onload = () => resolve()
    link.onerror = () => reject(new Error(`Failed to load font: ${fontName}`))
    document.head.appendChild(link)
  })
}
