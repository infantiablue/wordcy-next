import { createServiceClient } from '@/lib/supabase/service'
import { getAllAuthors } from '@/lib/queries/authors'
import { generateAuthorSitemapEntries, generateSitemapXml } from '@/lib/seo/sitemap-utils'

// Revalidate authors sitemap every 24 hours (authors don't change often)
export const revalidate = 86400

export async function GET() {
  try {
    const supabase = createServiceClient()

    // Fetch authors and their timestamps in parallel
    const [authors, authorsData] = await Promise.all([
      getAllAuthors(supabase),
      supabase.from('authors').select('slug, updated_at'),
    ])

    // Build author timestamp map
    const authorTimestamps = new Map()
    for (const a of authorsData.data || []) {
      authorTimestamps.set(a.slug, a.updated_at)
    }

    // Fallback date for authors without timestamps
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const entries = generateAuthorSitemapEntries(
      authors.map((a) => ({
        slug: a.slug,
        updated_at: authorTimestamps.get(a.slug) || thirtyDaysAgo,
      }))
    )

    const xml = generateSitemapXml(entries)

    return new Response(xml, {
      headers: {
        'Content-Type': 'application/xml',
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
      },
    })
  } catch (error) {
    console.error('Authors sitemap error:', error)
    return new Response('Error generating sitemap', { status: 500 })
  }
}
