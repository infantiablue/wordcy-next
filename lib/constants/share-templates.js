/**
 * Share template constants - single source of truth
 * Used by admin settings page and API route validation
 */

export const SHARE_TEMPLATES = [
  {
    id: 'editorial',
    name: 'Editorial Magazine',
    description: 'Kinfolk/Monocle aesthetic with elegant whitespace, horizontal divider, and refined typography.',
  },
  {
    id: 'gradient',
    name: 'Gradient Accent Card',
    description: 'Modern card with amber gradient stripe at top. Instagram-friendly with centered quote.',
  },
  {
    id: 'book-hero',
    name: 'Book-Centric Hero',
    description: 'Large book cover as visual anchor with quote beside it. Great for book lovers.',
  },
]

export const VALID_TEMPLATE_IDS = SHARE_TEMPLATES.map(t => t.id)

export const DEFAULT_TEMPLATE = 'editorial'
