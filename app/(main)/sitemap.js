import { BASE_URL } from '@/lib/constants'
import { createServiceClient } from '@/lib/supabase/service'
import { getAllAuthors } from '@/lib/queries/authors'
import { getAllBooks } from '@/lib/queries/books'
import {
  generateStaticSitemapEntries,
  generateAuthorSitemapEntries,
  generateBookSitemapEntries,
  generateQuoteSitemapEntries,
  generateProfileSitemapEntries,
} from '@/lib/seo/sitemap-utils'

// Revalidate sitemap every 24 hours
export const revalidate = 86400

export default async function sitemap() {
  // Static pages
  const staticPages = generateStaticSitemapEntries()

  try {
    const supabase = createServiceClient()

    // Fetch all data in parallel for better performance
    const [quotesResult, profilesResult, authors, books] = await Promise.all([
      supabase
        .from('quotes')
        .select('id, updated_at')
        .eq('is_public', true)
        .order('updated_at', { ascending: false })
        .limit(3000),
      supabase
        .from('profiles')
        .select('username, updated_at')
        .not('username', 'is', null)
        .limit(1000),
      getAllAuthors(supabase),
      getAllBooks(supabase),
    ])

    // Generate entries for each page type
    const quotePages = generateQuoteSitemapEntries(
      (quotesResult.data || []).map((q) => ({
        id: q.id,
        updated_at: q.updated_at,
      }))
    )

    const profilePages = generateProfileSitemapEntries(
      (profilesResult.data || []).map((p) => ({
        username: p.username,
        updated_at: p.updated_at,
      }))
    )

    const authorPages = generateAuthorSitemapEntries(
      authors.map((a) => ({
        slug: a.slug,
        updated_at: new Date(),
      }))
    )

    const bookPages = generateBookSitemapEntries(
      books.map((b) => ({
        slug: b.slug,
        updated_at: b.updated_at || new Date(),
      }))
    )

    return [
      ...staticPages,
      ...authorPages,
      ...bookPages,
      ...quotePages,
      ...profilePages,
    ]
  } catch (error) {
    // If database fetch fails, return static pages only
    console.error('Sitemap generation error:', error)
    return staticPages
  }
}
