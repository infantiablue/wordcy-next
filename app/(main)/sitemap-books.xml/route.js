import { createServiceClient } from '@/lib/supabase/service'
import { getAllBooks } from '@/lib/queries/books'
import { generateBookSitemapEntries, generateSitemapXml } from '@/lib/seo/sitemap-utils'

// Revalidate books sitemap every 24 hours (books don't change often)
export const revalidate = 86400

export async function GET() {
  try {
    const supabase = createServiceClient()

    const books = await getAllBooks(supabase)

    const entries = generateBookSitemapEntries(
      books.map((b) => ({
        slug: b.slug,
        updated_at: b.updated_at || new Date(),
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
    console.error('Books sitemap error:', error)
    return new Response('Error generating sitemap', { status: 500 })
  }
}
