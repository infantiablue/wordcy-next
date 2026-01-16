import { NextResponse } from 'next/server'
import { verifyAdminAccess } from '@/lib/admin'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { getAllAuthors, slugifyAuthor } from '@/lib/queries/authors'

/**
 * GET /api/admin/authors
 * Get all authors with their generation status
 */
export async function GET() {
  const { authorized } = await verifyAdminAccess(createClient)
  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const supabase = createServiceClient()

    // Get all unique authors from books
    const authorsFromBooks = await getAllAuthors(supabase)

    // Get existing author records
    const { data: existingAuthors } = await supabase
      .from('authors')
      .select('*')

    const existingMap = new Map(
      (existingAuthors || []).map((a) => [a.slug, a])
    )

    // Merge data
    const authors = authorsFromBooks.map((author) => {
      const existing = existingMap.get(author.slug)
      return {
        ...author,
        id: existing?.id || null,
        bio_summary: existing?.bio_summary || null,
        writing_style: existing?.writing_style || null,
        notable_themes: existing?.notable_themes || null,
        reader_appeal: existing?.reader_appeal || null,
        ai_generated_at: existing?.ai_generated_at || null,
        ai_reviewed: existing?.ai_reviewed || false,
        hasGeneratedContent: !!existing?.bio_summary,
      }
    })

    return NextResponse.json({
      authors,
      stats: {
        total: authors.length,
        generated: authors.filter((a) => a.hasGeneratedContent).length,
        reviewed: authors.filter((a) => a.ai_reviewed).length,
      },
    })
  } catch (error) {
    console.error('Error fetching authors:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * PATCH /api/admin/authors
 * Update author data (for editing or marking as reviewed)
 * Body: { slug: string, updates: Object }
 */
export async function PATCH(request) {
  const { authorized } = await verifyAdminAccess(createClient)
  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { slug, updates } = await request.json()
    if (!slug) {
      return NextResponse.json({ error: 'slug is required' }, { status: 400 })
    }

    const supabase = createServiceClient()

    // Only allow updating specific fields
    const allowedFields = [
      'bio_summary',
      'writing_style',
      'notable_themes',
      'reader_appeal',
      'ai_reviewed',
      'birth_year',
      'death_year',
      'nationality',
      'wikipedia_url',
    ]

    const sanitizedUpdates = {}
    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        sanitizedUpdates[field] = updates[field]
      }
    }

    const { data, error } = await supabase
      .from('authors')
      .update(sanitizedUpdates)
      .eq('slug', slug)
      .select()
      .single()

    if (error) {
      console.error('Error updating author:', error)
      return NextResponse.json({ error: 'Failed to update author' }, { status: 500 })
    }

    return NextResponse.json({ success: true, author: data })
  } catch (error) {
    console.error('Error in PATCH /api/admin/authors:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
