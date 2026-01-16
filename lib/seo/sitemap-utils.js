import { BASE_URL } from '@/lib/constants'

/**
 * Generate sitemap entry
 * @param {string} path - URL path (without base)
 * @param {Object} options - { lastModified, changeFrequency, priority }
 */
export function createSitemapEntry(path, options = {}) {
  const {
    lastModified = new Date(),
    changeFrequency = 'weekly',
    priority = 0.5,
  } = options

  return {
    url: `${BASE_URL}${path}`,
    lastModified: lastModified instanceof Date ? lastModified.toISOString() : lastModified,
    changeFrequency,
    priority,
  }
}

/**
 * Generate sitemap entries for authors
 * @param {Array} authors - Array of author objects with slug and updated_at
 */
export function generateAuthorSitemapEntries(authors) {
  return authors.map((author) =>
    createSitemapEntry(`/author/${author.slug}`, {
      lastModified: author.updated_at || new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    })
  )
}

/**
 * Generate sitemap entries for books
 * @param {Array} books - Array of book objects with slug and updated_at
 */
export function generateBookSitemapEntries(books) {
  return books.map((book) =>
    createSitemapEntry(`/book/${book.slug}`, {
      lastModified: book.updated_at || new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    })
  )
}

/**
 * Generate sitemap entries for quotes
 * @param {Array} quotes - Array of quote objects with id and updated_at
 */
export function generateQuoteSitemapEntries(quotes) {
  return quotes.map((quote) =>
    createSitemapEntry(`/q/${quote.id}`, {
      lastModified: quote.updated_at || new Date(),
      changeFrequency: 'weekly',
      priority: 0.6,
    })
  )
}

/**
 * Generate sitemap entries for user profiles
 * @param {Array} profiles - Array of profile objects with username and updated_at
 */
export function generateProfileSitemapEntries(profiles) {
  return profiles.map((profile) =>
    createSitemapEntry(`/u/${profile.username}`, {
      lastModified: profile.updated_at || new Date(),
      changeFrequency: 'weekly',
      priority: 0.5,
    })
  )
}

/**
 * Static pages configuration
 */
export const STATIC_PAGES = [
  { path: '/', changeFrequency: 'daily', priority: 1.0 },
  { path: '/explore', changeFrequency: 'daily', priority: 0.8 },
  { path: '/authors', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/books-browse', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/zen', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/privacy', changeFrequency: 'monthly', priority: 0.4 },
  { path: '/terms', changeFrequency: 'monthly', priority: 0.4 },
  { path: '/auth/login', changeFrequency: 'monthly', priority: 0.3 },
  { path: '/auth/signup', changeFrequency: 'monthly', priority: 0.3 },
]

/**
 * Generate static page sitemap entries
 */
export function generateStaticSitemapEntries() {
  const now = new Date()
  return STATIC_PAGES.map((page) =>
    createSitemapEntry(page.path, {
      lastModified: now,
      changeFrequency: page.changeFrequency,
      priority: page.priority,
    })
  )
}
