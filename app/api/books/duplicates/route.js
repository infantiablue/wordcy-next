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

    // Get user's saved quotes via user_saves (includes both user-created and saved crawled quotes)
    const { data: saves, error: savesError } = await supabase
      .from('user_saves')
      .select(`
        quote_id,
        quotes (
          id,
          book_id,
          books (
            id,
            title,
            author,
            cover_url,
            thumbnail_url
          )
        )
      `)
      .eq('user_id', user.id);

    if (savesError) {
      return NextResponse.json(
        { error: 'Failed to fetch books' },
        { status: 500 }
      );
    }

    // Aggregate books with quote counts
    const bookMap = new Map();
    saves?.forEach(save => {
      const book = save.quotes?.books;
      if (!book?.id) return;

      if (bookMap.has(book.id)) {
        bookMap.get(book.id).quoteCount++;
      } else {
        bookMap.set(book.id, {
          id: book.id,
          title: book.title,
          author: book.author,
          cover_url: book.cover_url,
          thumbnail_url: book.thumbnail_url,
          quoteCount: 1
        });
      }
    });

    const booksWithCounts = Array.from(bookMap.values());

    if (booksWithCounts.length < 2) {
      // Need at least 2 books to have duplicates
      return NextResponse.json({ groups: [] });
    }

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
