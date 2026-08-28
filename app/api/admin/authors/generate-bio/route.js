import { NextResponse } from 'next/server'
import { verifyAdminAccess } from '@/lib/admin'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { generateAuthorBio } from '@/lib/ai/generate-author-bio'
import { slugifyAuthor } from '@/lib/queries/authors'
import { getConfiguredAiSettings } from '@/lib/queries/config'

/**
 * POST /api/admin/authors/generate-bio
 * Generate AI bio for a single author
 * Body: { authorName: string }
 */
export async function POST(request) {
  // Verify admin access
  const { authorized } = await verifyAdminAccess(createClient)
  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { authorName } = await request.json()
    if (!authorName) {
      return NextResponse.json({ error: 'authorName is required' }, { status: 400 })
    }

    const supabase = createServiceClient()
    const slug = slugifyAuthor(authorName)

    // Get configured AI model
    const aiSettings = await getConfiguredAiSettings(supabase)

    // Get books by this author for context
    const { data: books } = await supabase
      .from('books')
      .select('title')
      .ilike('author', authorName)

    const bookTitles = books?.map((b) => b.title) || []

    // Generate bio using OpenAI
    const bio = await generateAuthorBio(authorName, bookTitles, aiSettings)
    if (!bio) {
      return NextResponse.json({ error: 'Failed to generate bio' }, { status: 500 })
    }

    // Upsert to authors table
    const { data, error } = await supabase
      .from('authors')
      .upsert(
        {
          name: authorName,
          slug,
          bio_summary: bio.bio_summary,
          writing_style: bio.writing_style,
          notable_themes: bio.notable_themes,
          reader_appeal: bio.reader_appeal,
          ai_generated_at: new Date().toISOString(),
          ai_reviewed: false,
        },
        { onConflict: 'slug' }
      )
      .select()
      .single()

    if (error) {
      console.error('Error saving author bio:', error)
      return NextResponse.json({ error: 'Failed to save bio' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      author: data,
    })
  } catch (error) {
    console.error('Error in generate-bio API:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
