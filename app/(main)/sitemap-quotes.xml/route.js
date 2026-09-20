import { createServiceClient } from '@/lib/supabase/service'
import { generateQuoteSitemapEntries, generateSitemapXml } from '@/lib/seo/sitemap-utils'

// Revalidate quotes sitemap every 1 hour for fast indexing of new content
export const revalidate = 3600

const SITEMAP_PAGE_SIZE = 1000

async function getAllIndexableQuotes(supabase) {
  const quotes = []

  for (let from = 0; ; from += SITEMAP_PAGE_SIZE) {
    const { data, error } = await supabase
      .from('quotes')
      .select('id, updated_at, books!inner(id)')
      .eq('is_public', true)
      .eq('source', 'user')
      .order('updated_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, from + SITEMAP_PAGE_SIZE - 1)

    if (error) throw error

    quotes.push(...(data || []))
    if (!data || data.length < SITEMAP_PAGE_SIZE) return quotes
  }
}

export async function GET() {
  try {
    const supabase = createServiceClient()

    // Imported Goodreads quotes stay available to readers but are noindexed
    // as duplicate third-party content; list original public quotes only.
    const quotes = await getAllIndexableQuotes(supabase)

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
