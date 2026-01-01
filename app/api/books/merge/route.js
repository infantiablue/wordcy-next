import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

/**
 * POST /api/books/merge
 * Merge quotes from source book into target book
 * Body: { sourceBookId, targetBookId, keepSourceCover: boolean }
 */
export async function POST(request) {
  try {
    const supabase = await createClient();

    // Verify authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { sourceBookId, targetBookId, keepSourceCover } = body;

    // Validate input
    if (!sourceBookId || !targetBookId) {
      return NextResponse.json(
        { error: 'sourceBookId and targetBookId are required' },
        { status: 400 }
      );
    }

    if (sourceBookId === targetBookId) {
      return NextResponse.json(
        { error: 'Cannot merge a book with itself' },
        { status: 400 }
      );
    }

    // Get both books
    const { data: sourceBook, error: sourceError } = await supabase
      .from('books')
      .select('id, title, author, cover_url, thumbnail_url')
      .eq('id', sourceBookId)
      .single();

    if (sourceError || !sourceBook) {
      return NextResponse.json(
        { error: 'Source book not found' },
        { status: 404 }
      );
    }

    const { data: targetBook, error: targetError } = await supabase
      .from('books')
      .select('id, title, author, cover_url, thumbnail_url')
      .eq('id', targetBookId)
      .single();

    if (targetError || !targetBook) {
      return NextResponse.json(
        { error: 'Target book not found' },
        { status: 404 }
      );
    }

    // Verify user has quotes in source book
    const { data: sourceQuotes, error: sourceQuotesError } = await supabase
      .from('quotes')
      .select('id, content')
      .eq('book_id', sourceBookId)
      .eq('user_id', user.id);

    if (sourceQuotesError) {
      return NextResponse.json(
        { error: 'Failed to fetch source quotes' },
        { status: 500 }
      );
    }

    if (!sourceQuotes || sourceQuotes.length === 0) {
      return NextResponse.json(
        { error: 'No quotes found in source book for this user' },
        { status: 400 }
      );
    }

    // Get existing quotes in target book to check for duplicates
    const { data: targetQuotes } = await supabase
      .from('quotes')
      .select('content')
      .eq('book_id', targetBookId)
      .eq('user_id', user.id);

    const targetContentHashes = new Set(
      (targetQuotes || []).map(q => q.content.trim().toLowerCase())
    );

    // Filter out quotes that would be duplicates
    const quotesToMerge = sourceQuotes.filter(
      q => !targetContentHashes.has(q.content.trim().toLowerCase())
    );
    const skippedCount = sourceQuotes.length - quotesToMerge.length;

    // Update quotes to point to target book
    let mergedCount = 0;
    if (quotesToMerge.length > 0) {
      const quoteIds = quotesToMerge.map(q => q.id);
      const { error: updateError, count } = await supabase
        .from('quotes')
        .update({ book_id: targetBookId })
        .in('id', quoteIds)
        .eq('user_id', user.id);

      if (updateError) {
        console.error('Failed to merge quotes:', updateError);
        return NextResponse.json(
          { error: 'Failed to merge quotes' },
          { status: 500 }
        );
      }

      mergedCount = quotesToMerge.length;
    }

    // Update cover if requested
    if (keepSourceCover && sourceBook.cover_url) {
      const { error: coverError } = await supabase
        .from('books')
        .update({
          cover_url: sourceBook.cover_url,
          thumbnail_url: sourceBook.thumbnail_url
        })
        .eq('id', targetBookId);

      if (coverError) {
        console.error('Failed to update cover:', coverError);
        // Non-critical, continue anyway
      }
    }

    // Check if source book has any remaining quotes (from any user)
    const { count: remainingQuotes } = await supabase
      .from('quotes')
      .select('id', { count: 'exact', head: true })
      .eq('book_id', sourceBookId);

    // Delete source book if no quotes remain
    let sourceDeleted = false;
    if (remainingQuotes === 0) {
      const { error: deleteError } = await supabase
        .from('books')
        .delete()
        .eq('id', sourceBookId);

      if (deleteError) {
        console.error('Failed to delete source book:', deleteError);
        // Non-critical, book is just orphaned
      } else {
        sourceDeleted = true;
      }
    }

    return NextResponse.json({
      success: true,
      mergedQuotesCount: mergedCount,
      skippedDuplicates: skippedCount,
      sourceDeleted,
      targetBook: {
        id: targetBook.id,
        title: targetBook.title,
        author: targetBook.author
      }
    });

  } catch (error) {
    console.error('Merge error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
