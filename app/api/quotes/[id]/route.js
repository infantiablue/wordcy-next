import { createClient } from '@/lib/supabase/server'
import { isValidUUID } from '@/lib/utils'

/**
 * GET /api/quotes/[id]
 * Fetch public quote data by ID for preview purposes
 * Only returns quotes that are public (is_public = true)
 */
export async function GET(request, { params }) {
  try {
    const { id } = await params

    // Validate UUID format
    if (!id || !isValidUUID(id)) {
      return Response.json({ error: 'Invalid quote ID' }, { status: 400 })
    }

    // Use regular client (respects RLS) instead of service client
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('quotes')
      .select('id, content, is_public, books(title, author)')
      .eq('id', id)
      .eq('is_public', true) // Only return public quotes
      .single()

    if (error || !data) {
      return Response.json({ error: 'Quote not found' }, { status: 404 })
    }

    return Response.json({
      id: data.id,
      content: data.content,
      author: data.books?.author || 'Unknown',
      book_title: data.books?.title || 'Unknown',
    })
  } catch (error) {
    console.error('Quote fetch error:', error)
    return Response.json({ error: 'Failed to fetch quote' }, { status: 500 })
  }
}
