import { createServiceClient } from '@/lib/supabase/service'
import { getAllTopics } from '@/lib/queries/topics'
import { generateTopicSitemapEntries, generateSitemapXml } from '@/lib/seo/sitemap-utils'

// Revalidate topics sitemap every 24 hours
export const revalidate = 86400

export async function GET() {
  try {
    const supabase = createServiceClient()

    // Fetch topics with quote counts > 0
    const topics = await getAllTopics(supabase)
    const activeTopics = topics.filter(t => t.quote_count > 0)

    const entries = generateTopicSitemapEntries(activeTopics)

    const xml = generateSitemapXml(entries)

    return new Response(xml, {
      headers: {
        'Content-Type': 'application/xml',
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
      },
    })
  } catch (error) {
    console.error('Topics sitemap error:', error)
    return new Response('Error generating sitemap', { status: 500 })
  }
}
