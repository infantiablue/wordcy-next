import { generateSitemapIndexXml } from '@/lib/seo/sitemap-utils'

export const revalidate = 3600

const SITEMAP_PATHS = [
  '/sitemap-static.xml',
  '/sitemap-authors.xml',
  '/sitemap-books.xml',
  '/sitemap-quotes.xml',
  '/sitemap-topics.xml',
  '/sitemap-profiles.xml',
]

export async function GET() {
  return new Response(generateSitemapIndexXml(SITEMAP_PATHS), {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  })
}
