/**
 * Centralized font configuration for the entire application
 * Single source of truth for all font lists
 */

/**
 * Master font list with flags for display and image usage
 * - forDisplay: Available in user profile font selector
 * - forImage: Available for share image generation
 */
export const FONTS = [
  // Sans-serif fonts
  { name: 'Inter', value: 'Inter', category: 'sans-serif', forDisplay: true, forImage: true },
  { name: 'Roboto', value: 'Roboto', category: 'sans-serif', forDisplay: true, forImage: true },
  { name: 'Open Sans', value: 'Open Sans', category: 'sans-serif', forDisplay: true, forImage: true },
  { name: 'Lato', value: 'Lato', category: 'sans-serif', forDisplay: true, forImage: true },
  { name: 'Montserrat', value: 'Montserrat', category: 'sans-serif', forDisplay: true, forImage: true },
  { name: 'Source Sans Pro', value: 'Source Sans Pro', category: 'sans-serif', forDisplay: true, forImage: false },
  { name: 'Nunito', value: 'Nunito', category: 'sans-serif', forDisplay: true, forImage: false },
  { name: 'Raleway', value: 'Raleway', category: 'sans-serif', forDisplay: true, forImage: false },
  { name: 'Ubuntu', value: 'Ubuntu', category: 'sans-serif', forDisplay: true, forImage: false },

  // Serif fonts
  { name: 'Merriweather', value: 'Merriweather', category: 'serif', forDisplay: true, forImage: true },
  { name: 'Playfair Display', value: 'Playfair Display', category: 'serif', forDisplay: true, forImage: true },
  { name: 'Lora', value: 'Lora', category: 'serif', forDisplay: true, forImage: true },
  { name: 'Crimson Text', value: 'Crimson Text', category: 'serif', forDisplay: true, forImage: true },
  { name: 'Libre Baskerville', value: 'Libre Baskerville', category: 'serif', forDisplay: true, forImage: true },
  { name: 'Source Serif Pro', value: 'Source Serif Pro', category: 'serif', forDisplay: false, forImage: true },
  { name: 'EB Garamond', value: 'EB Garamond', category: 'serif', forDisplay: false, forImage: true },
  { name: 'Roboto Slab', value: 'Roboto Slab', category: 'serif', forDisplay: false, forImage: true },
  { name: 'PT Serif', value: 'PT Serif', category: 'serif', forDisplay: false, forImage: true },
  { name: 'Noto Serif', value: 'Noto Serif', category: 'serif', forDisplay: false, forImage: true },
  { name: 'IBM Plex Serif', value: 'IBM Plex Serif', category: 'serif', forDisplay: false, forImage: true },
  { name: 'Cormorant Garamond', value: 'Cormorant Garamond', category: 'serif', forDisplay: false, forImage: true },
  { name: 'Spectral', value: 'Spectral', category: 'serif', forDisplay: false, forImage: true },
]

/**
 * Fonts available for user display preference (profile settings)
 */
export const DISPLAY_FONTS = FONTS.filter(f => f.forDisplay)

/**
 * Fonts available for share image generation
 */
export const IMAGE_FONTS = FONTS.filter(f => f.forImage)

/**
 * Default font for quote display
 */
export const DEFAULT_DISPLAY_FONT = 'Inter'

/**
 * Default font for quote images
 */
export const DEFAULT_IMAGE_FONT = 'Crimson Text'

/**
 * Maps font names to CSS font-family values with appropriate fallbacks
 */
export const FONT_CSS_MAP = {
  // Sans-serif
  'Inter': "'Inter', system-ui, sans-serif",
  'Roboto': "'Roboto', system-ui, sans-serif",
  'Open Sans': "'Open Sans', system-ui, sans-serif",
  'Lato': "'Lato', system-ui, sans-serif",
  'Montserrat': "'Montserrat', system-ui, sans-serif",
  'Source Sans Pro': "'Source Sans Pro', system-ui, sans-serif",
  'Nunito': "'Nunito', system-ui, sans-serif",
  'Raleway': "'Raleway', system-ui, sans-serif",
  'Ubuntu': "'Ubuntu', system-ui, sans-serif",
  // Serif
  'Merriweather': "'Merriweather', Georgia, serif",
  'Playfair Display': "'Playfair Display', Georgia, serif",
  'Lora': "'Lora', Georgia, serif",
  'Crimson Text': "'Crimson Text', Georgia, serif",
  'Libre Baskerville': "'Libre Baskerville', Georgia, serif",
  'Source Serif Pro': "'Source Serif Pro', Georgia, serif",
  'EB Garamond': "'EB Garamond', Georgia, serif",
  'Roboto Slab': "'Roboto Slab', Georgia, serif",
  'PT Serif': "'PT Serif', Georgia, serif",
  'Noto Serif': "'Noto Serif', Georgia, serif",
  'IBM Plex Serif': "'IBM Plex Serif', Georgia, serif",
  'Cormorant Garamond': "'Cormorant Garamond', Georgia, serif",
  'Spectral': "'Spectral', Georgia, serif",
}

/**
 * Get CSS font-family value for a font name
 * @param {string} fontName - The font name
 * @returns {string} CSS font-family value with fallbacks
 */
export function getFontFamilyCSS(fontName) {
  return FONT_CSS_MAP[fontName] || FONT_CSS_MAP[DEFAULT_IMAGE_FONT]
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
