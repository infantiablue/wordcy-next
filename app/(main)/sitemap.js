import { BASE_URL } from '@/lib/constants'

// Revalidate sitemap index every 1 hour
export const revalidate = 3600

/**
 * Sitemap Index - points to individual sitemaps for better crawler efficiency
 * Each sub-sitemap has its own revalidation schedule
 */
export default async function sitemap() {
  const now = new Date().toISOString()

  return [
    {
      url: `${BASE_URL}/sitemap-static.xml`,
      lastModified: now,
    },
    {
      url: `${BASE_URL}/sitemap-authors.xml`,
      lastModified: now,
    },
    {
      url: `${BASE_URL}/sitemap-books.xml`,
      lastModified: now,
    },
    {
      url: `${BASE_URL}/sitemap-quotes.xml`,
      lastModified: now,
    },
    {
      url: `${BASE_URL}/sitemap-topics.xml`,
      lastModified: now,
    },
    {
      url: `${BASE_URL}/sitemap-profiles.xml`,
      lastModified: now,
    },
  ]
}
