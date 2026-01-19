import { generateStaticSitemapEntries, generateSitemapXml } from '@/lib/seo/sitemap-utils'

// Revalidate static sitemap every 24 hours (content rarely changes)
export const revalidate = 86400

export async function GET() {
  const entries = generateStaticSitemapEntries()
  const xml = generateSitemapXml(entries)

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  })
}
