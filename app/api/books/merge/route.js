import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

/**
 * POST /api/books/merge
 * Merge quotes from source book into target book
 * Works with user_saves to handle both user-created and saved crawled quotes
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

    // Get ALL quotes user has saved (via user_saves) - includes both user-created and crawled
    const { data: userSaves, error: savesError } = await supabase
      .from('user_saves')
      .select(`
        id,
        quote_id,
        quotes (
          id,
          content,
          book_id,
          user_id
        )
      `)
      .eq('user_id', user.id);

    if (savesError) {
      console.error('Failed to fetch user saves:', savesError);
      return NextResponse.json(
        { error: 'Failed to fetch saved quotes' },
        { status: 500 }
      );
    }

    // Filter to get quotes from source and target books
    const sourceQuotes = (userSaves || [])
      .filter(s => s.quotes?.book_id === sourceBookId)
      .map(s => ({
        saveId: s.id,
        quoteId: s.quotes.id,
        content: s.quotes.content,
        isOwned: s.quotes.user_id === user.id
      }));

    const targetQuotes = (userSaves || [])
      .filter(s => s.quotes?.book_id === targetBookId)
      .map(s => ({
        saveId: s.id,
        quoteId: s.quotes.id,
        content: s.quotes.content,
        isOwned: s.quotes.user_id === user.id
      }));

    if (sourceQuotes.length === 0) {
      return NextResponse.json(
        { error: 'No saved quotes found in source book' },
        { status: 400 }
      );
    }

    // Build a set of normalized target content for deduplication
    const targetContentSet = new Set(
      targetQuotes.map(q => q.content.trim().toLowerCase())
    );

    // Also get ALL quotes in target book (not just user's saved) for content matching
    const { data: allTargetQuotes } = await supabase
      .from('quotes')
      .select('id, content')
      .eq('book_id', targetBookId);

    // Map of normalized content to quote ID in target book
    const targetContentToId = new Map(
      (allTargetQuotes || []).map(q => [q.content.trim().toLowerCase(), q.id])
    );

    // Process each source quote
    let movedCount = 0;      // User-created quotes moved to target book
    let relinkedCount = 0;   // Saves moved to equivalent quote in target
    let skippedCount = 0;    // Already have this quote in target (saved)
    let unsavedCount = 0;    // Crawled quotes with no equivalent in target

    for (const quote of sourceQuotes) {
      const normalizedContent = quote.content.trim().toLowerCase();
      const alreadySavedInTarget = targetContentSet.has(normalizedContent);

      if (alreadySavedInTarget) {
        // User already has this quote saved in target book - just remove source save
        await supabase
          .from('user_saves')
          .delete()
          .eq('id', quote.saveId);
        skippedCount++;
        continue;
      }

      // Check if equivalent content exists in target book (even if not saved by user)
      const equivalentTargetQuoteId = targetContentToId.get(normalizedContent);

      if (quote.isOwned) {
        // User owns this quote - move it to target book
        const { error: moveError } = await supabase
          .from('quotes')
          .update({ book_id: targetBookId })
          .eq('id', quote.quoteId);

        if (moveError) {
          console.error('Failed to move quote:', moveError);
          continue;
        }
        movedCount++;
      } else if (equivalentTargetQuoteId) {
        // Crawled quote - equivalent exists in target, relink the save
        // First delete the old save
        await supabase
          .from('user_saves')
          .delete()
          .eq('id', quote.saveId);

        // Then create save for the target quote (ignore duplicate errors)
        const { error: insertError } = await supabase
          .from('user_saves')
          .insert({ user_id: user.id, quote_id: equivalentTargetQuoteId });

        if (insertError && insertError.code !== '23505') {
          console.error('Failed to relink save:', insertError);
        }
        relinkedCount++;
      } else {
        // Crawled quote with no equivalent in target - just unsave
        await supabase
          .from('user_saves')
          .delete()
          .eq('id', quote.saveId);
        unsavedCount++;
      }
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
      movedQuotes: movedCount,        // User-created quotes moved
      relinkedQuotes: relinkedCount,  // Saves moved to equivalent in target
      skippedDuplicates: skippedCount, // Already saved in target
      unsavedQuotes: unsavedCount,    // Crawled with no equivalent (removed)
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
