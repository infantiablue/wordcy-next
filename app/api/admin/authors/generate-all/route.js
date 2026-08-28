import { NextResponse } from 'next/server'
import { verifyAdminAccess } from '@/lib/admin'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { generateAuthorBio } from '@/lib/ai/generate-author-bio'
import { getAllAuthors, slugifyAuthor } from '@/lib/queries/authors'
import { getConfiguredAiSettings } from '@/lib/queries/config'

/**
 * POST /api/admin/authors/generate-all
 * Generate AI bios for all authors that don't have one yet
 */
export async function POST() {
  const { authorized } = await verifyAdminAccess(createClient)
  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const supabase = createServiceClient()

    // Get configured AI model
    const aiSettings = await getConfiguredAiSettings(supabase)

    // Get all unique authors from books
    const authorsFromBooks = await getAllAuthors(supabase)

    // Get existing author records
    const { data: existingAuthors } = await supabase
      .from('authors')
      .select('slug, bio_summary')

    const existingMap = new Map(
      (existingAuthors || []).map((a) => [a.slug, a])
    )

    // Filter to authors without generated content
    const authorsToGenerate = authorsFromBooks.filter(
      (a) => !existingMap.get(a.slug)?.bio_summary
    )

    if (authorsToGenerate.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'All authors already have generated content',
        generated: 0,
        failed: 0,
      })
    }

    // Get books for each author
    const { data: allBooks } = await supabase
      .from('books')
      .select('title, author')

    const booksByAuthor = new Map()
    for (const book of allBooks || []) {
      const slug = slugifyAuthor(book.author)
      if (!booksByAuthor.has(slug)) {
        booksByAuthor.set(slug, [])
      }
      booksByAuthor.get(slug).push(book.title)
    }

    // Generate bios (with rate limiting)
    const results = { generated: 0, failed: 0, errors: [] }

    for (const author of authorsToGenerate) {
      const bookTitles = booksByAuthor.get(author.slug) || []

      try {
        const bio = await generateAuthorBio(author.name, bookTitles, aiSettings)

        if (bio) {
          // Upsert to authors table
          const { error } = await supabase
            .from('authors')
            .upsert(
              {
                name: author.name,
                slug: author.slug,
                bio_summary: bio.bio_summary,
                writing_style: bio.writing_style,
                notable_themes: bio.notable_themes,
                reader_appeal: bio.reader_appeal,
                ai_generated_at: new Date().toISOString(),
                ai_reviewed: false,
              },
              { onConflict: 'slug' }
            )

          if (error) {
            results.failed++
            results.errors.push({ author: author.name, error: error.message })
          } else {
            results.generated++
          }
        } else {
          results.failed++
          results.errors.push({ author: author.name, error: 'Generation returned null' })
        }
      } catch (error) {
        results.failed++
        results.errors.push({ author: author.name, error: error.message })
      }

      // Rate limiting delay (200ms between requests)
      await new Promise((resolve) => setTimeout(resolve, 200))
    }

    return NextResponse.json({
      success: true,
      total: authorsToGenerate.length,
      generated: results.generated,
      failed: results.failed,
      errors: results.errors.slice(0, 10), // Only return first 10 errors
    })
  } catch (error) {
    console.error('Error in generate-all API:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
