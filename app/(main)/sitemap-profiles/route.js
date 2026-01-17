import { createServiceClient } from '@/lib/supabase/service'
import { generateProfileSitemapEntries, generateSitemapXml } from '@/lib/seo/sitemap-utils'

// Revalidate profiles sitemap every 12 hours
export const revalidate = 43200

export async function GET() {
  try {
    const supabase = createServiceClient()

    // Get profiles with usernames, ordered by most recently updated
    const { data: profiles, error } = await supabase
      .from('profiles')
      .select('username, updated_at')
      .not('username', 'is', null)
      .order('updated_at', { ascending: false })
      .limit(500)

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
