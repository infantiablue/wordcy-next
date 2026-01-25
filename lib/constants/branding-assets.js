/**
 * Branding assets for shareable quote images
 * Contains logo as base64-encoded SVG for both html2canvas and Satori compatibility
 */

// Wordcy logo as inline SVG - simplified book icon
// Orange/amber colors matching brand (#d97706, #f59e0b)
// Simplified for Satori compatibility (no text elements, no comments)
export const WORDCY_LOGO_SVG = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath d='M4 8c0-1 .5-2 2-2.5C8.5 4.8 12 5 16 7c4-2 7.5-2.2 10-1.5 1.5.5 2 1.5 2 2.5v16c0 1-.5 1.8-1.5 2-2.5.5-6 .2-10.5-2-4.5 2.2-8 2.5-10.5 2-1-.2-1.5-1-1.5-2V8z' fill='%23d97706'/%3E%3Cpath d='M6 9c2-.8 5-.8 10 1v13c-5-1.8-8-1.8-10-1V9z' fill='%23fef3c7'/%3E%3Cpath d='M26 9c-2-.8-5-.8-10 1v13c5-1.8 8-1.8 10-1V9z' fill='%23fef3c7'/%3E%3Cpath d='M14.5 5h3v10l-1.5-1.5-1.5 1.5V5z' fill='%23f59e0b'/%3E%3C/svg%3E`

// Logo size presets for different use cases
export const LOGO_SIZE = {
  small: { width: 20, height: 20 },
  medium: { width: 28, height: 28 },
  large: { width: 36, height: 36 },
}

// Gap between logo and text in branding
export const LOGO_TEXT_GAP = 8
