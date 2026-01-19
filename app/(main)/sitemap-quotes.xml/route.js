import { createServiceClient } from '@/lib/supabase/service'
import { generateQuoteSitemapEntries, generateSitemapXml } from '@/lib/seo/sitemap-utils'

// Revalidate quotes sitemap every 1 hour for fast indexing of new content
export const revalidate = 3600

export async function GET() {
  try {
    const supabase = createServiceClient()

    // Calculate 30 days ago for filtering recent quotes
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    // Prioritize quotes with engagement OR recent quotes (last 30 days)
    const { data: quotes, error } = await supabase
      .from('quotes')
      .select('id, updated_at, like_count, save_count')
      .eq('is_public', true)
      .or(`like_count.gt.0,save_count.gt.0,updated_at.gte.${thirtyDaysAgo.toISOString()}`)
      .order('like_count', { ascending: false })
      .limit(1500)

    if (error) {
      console.error('Error fetching quotes for sitemap:', error)
      return new Response('Error generating sitemap', { status: 500 })
    }

    const entries = generateQuoteSitemapEntries(
      (quotes || []).map((q) => ({
        id: q.id,
        updated_at: q.updated_at,
      }))
    )

    const xml = generateSitemapXml(entries)

    return new Response(xml, {
      headers: {
        'Content-Type': 'application/xml',
        'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      },
    })
  } catch (error) {
    console.error('Quotes sitemap error:', error)
    return new Response('Error generating sitemap', { status: 500 })
  }
}
