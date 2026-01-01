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

    // Get user's books with quote counts
    // First get all book IDs that have quotes from this user
    const { data: userQuotes, error: quotesError } = await supabase
      .from('quotes')
      .select('book_id')
      .eq('user_id', user.id);

    if (quotesError) {
      return NextResponse.json(
        { error: 'Failed to fetch user quotes' },
        { status: 500 }
      );
    }

    // Get unique book IDs
    const bookIds = [...new Set(userQuotes.map(q => q.book_id))];

    if (bookIds.length < 2) {
      // Need at least 2 books to have duplicates
      return NextResponse.json({ groups: [] });
    }

    // Get books with their details
    const { data: books, error: booksError } = await supabase
      .from('books')
      .select('id, title, author, cover_url, thumbnail_url')
      .in('id', bookIds);

    if (booksError) {
      return NextResponse.json(
        { error: 'Failed to fetch books' },
        { status: 500 }
      );
    }

    // Count quotes per book for this user
    const quoteCounts = {};
    userQuotes.forEach(q => {
      quoteCounts[q.book_id] = (quoteCounts[q.book_id] || 0) + 1;
    });

    // Add quote counts to books
    const booksWithCounts = books.map(book => ({
      ...book,
      quoteCount: quoteCounts[book.id] || 0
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
