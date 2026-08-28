import { createServiceClient } from '@/lib/supabase/service'
import { generateProfileSitemapEntries, generateSitemapXml } from '@/lib/seo/sitemap-utils'

// Revalidate profiles sitemap every 12 hours
export const revalidate = 43200

export async function GET() {
  try {
    const supabase = createServiceClient()

    // ponytail: 10k-save scan; replace with a database view if public saves outgrow it.
    const { data: saves, error: savesError } = await supabase
      .from('user_saves')
      .select('user_id, quotes!inner(id)')
      .eq('quotes.is_public', true)
      .limit(10000)

    if (savesError) {
      console.error('Error fetching public profile saves for sitemap:', savesError)
      return new Response('Error generating sitemap', { status: 500 })
    }

    const profileIds = [...new Set((saves || []).map((save) => save.user_id))]
    const { data: profiles, error } = profileIds.length
      ? await supabase
          .from('profiles')
          .select('username, updated_at')
          .in('id', profileIds)
          .not('username', 'is', null)
          .order('updated_at', { ascending: false })
          .limit(500)
      : { data: [], error: null }

    if (error) {
      console.error('Error fetching profiles for sitemap:', error)
      return new Response('Error generating sitemap', { status: 500 })
    }

    const entries = generateProfileSitemapEntries(
      (profiles || []).map((p) => ({
        username: p.username,
        updated_at: p.updated_at,
      }))
    )

    const xml = generateSitemapXml(entries)

    return new Response(xml, {
      headers: {
        'Content-Type': 'application/xml',
        'Cache-Control': 'public, max-age=43200, s-maxage=43200',
      },
    })
  } catch (error) {
    console.error('Profiles sitemap error:', error)
    return new Response('Error generating sitemap', { status: 500 })
  }
}
