import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { findSimilarBooks, findBestMatch } from '@/lib/book-similarity'

/**
 * POST /api/books/find-similar
 * Find similar books in the database for duplicate detection
 *
 * Request body:
 * {
 *   title: string,
 *   author: string,
 *   excludeId?: string,  // Exclude this book ID from results
 *   autoMerge?: boolean  // If true, returns best match for auto-merge
 * }
 *
 * Response:
 * {
 *   match: Book | null,      // Best match for auto-merge (if autoMerge=true and library book found)
 *   similarBooks: Array,     // All similar books found
 *   autoMerge: boolean       // Whether auto-merge is recommended
 * }
 */
export async function POST(request) {
  try {
    const supabase = await createClient()
    const body = await request.json()

    const { title, author, excludeId, autoMerge = false } = body

    if (!title || !author) {
      return NextResponse.json(
        { error: 'Title and author are required' },
        { status: 400 }
      )
    }

    const bookData = { title, author }
    const options = { threshold: 0.8, excludeId }

    if (autoMerge) {
      const result = await findBestMatch(supabase, bookData, options)
      return NextResponse.json(result)
    }

    const similarBooks = await findSimilarBooks(supabase, bookData, options)
    return NextResponse.json({
      match: null,
      similarBooks,
      autoMerge: false
    })
  } catch (error) {
    console.error('Error finding similar books:', error)
    return NextResponse.json(
      { error: 'Failed to find similar books' },
      { status: 500 }
    )
  }
}
