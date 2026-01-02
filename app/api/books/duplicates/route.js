import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { findDuplicateGroups } from '@/lib/string-similarity';

/**
 * GET /api/books/duplicates
 * Find potential duplicate books for the authenticated user
 * Returns: { groups: [{ books: [...], recommended: bookId }] }
 */
export async function GET() {
  try {
    const supabase = await createClient();

    // Verify authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's books with quote counts in a single query
    const { data: booksWithQuotes, error: booksError } = await supabase
      .from('books')
      .select('id, title, author, cover_url, thumbnail_url, quotes!inner(id)')
      .eq('quotes.user_id', user.id);

    if (booksError) {
      return NextResponse.json(
        { error: 'Failed to fetch books' },
        { status: 500 }
      );
    }

    if (!booksWithQuotes || booksWithQuotes.length < 2) {
      // Need at least 2 books to have duplicates
      return NextResponse.json({ groups: [] });
    }

    // Add quote counts to books (count quotes array length)
    const booksWithCounts = booksWithQuotes.map(book => ({
      id: book.id,
      title: book.title,
      author: book.author,
      cover_url: book.cover_url,
      thumbnail_url: book.thumbnail_url,
      quoteCount: book.quotes?.length || 0
    }));

    // Find duplicate groups
    const groups = findDuplicateGroups(booksWithCounts, 0.7);

    return NextResponse.json({ groups });

  } catch (error) {
    console.error('Duplicates detection error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
