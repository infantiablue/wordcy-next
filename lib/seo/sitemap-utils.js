import { BASE_URL } from '@/lib/constants'

/**
 * Calculate dynamic changeFrequency based on content age
 * @param {Date|string|null|undefined} updatedAt - Last modified date
 * @returns {string} changeFrequency value
 */
export function getChangeFrequency(updatedAt) {
  // Handle null/undefined - default to weekly
  if (!updatedAt) return 'weekly'

  const date = updatedAt instanceof Date ? updatedAt : new Date(updatedAt)

  // Handle invalid dates
  if (isNaN(date.getTime())) return 'weekly'

  const daysOld = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24))

  if (daysOld < 7) return 'daily'
  if (daysOld < 30) return 'weekly'
  return 'monthly'
}

/**
 * Generate XML string from sitemap entries
 * Shared utility to avoid duplication across sitemap routes
 * @param {Array} entries - Array of sitemap entry objects
 * @returns {string} XML sitemap string
 */
export function generateSitemapXml(entries) {
  const urls = entries
    .map(
      (entry) => `
  <url>
    <loc>${entry.url}</loc>
    <lastmod>${entry.lastModified}</lastmod>
    <changefreq>${entry.changeFrequency}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
    )
    .join('')

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`
}

export function generateSitemapIndexXml(paths) {
  const sitemaps = paths
    .map((path) => `
  <sitemap>
    <loc>${BASE_URL}${path}</loc>
  </sitemap>`)
    .join('')

  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemaps}
</sitemapindex>`
}

/**
 * Generate sitemap entry
 * @param {string} path - URL path (without base)
 * @param {Object} options - { lastModified, changeFrequency, priority, dynamicFrequency }
 */
export function createSitemapEntry(path, options = {}) {
  const {
    lastModified = new Date(),
    changeFrequency = 'weekly',
    priority = 0.5,
    dynamicFrequency = false,
  } = options

  // Use dynamic frequency based on lastModified if enabled
  const freq = dynamicFrequency ? getChangeFrequency(lastModified) : changeFrequency

  return {
    url: `${BASE_URL}${path}`,
    lastModified: lastModified instanceof Date ? lastModified.toISOString() : lastModified,
    changeFrequency: freq,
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
      priority: 0.6,
      dynamicFrequency: true, // Use dynamic frequency based on quote age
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
  { path: '/topics', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/zen', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/privacy', changeFrequency: 'monthly', priority: 0.4 },
  { path: '/terms', changeFrequency: 'monthly', priority: 0.4 },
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

/**
 * Generate sitemap entries for topics
 * @param {Array} topics - Array of topic objects with slug and updated_at
 */
export function generateTopicSitemapEntries(topics) {
  return topics.map((topic) =>
    createSitemapEntry(`/topics/${topic.slug}`, {
      lastModified: topic.updated_at || new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    })
  )
}
