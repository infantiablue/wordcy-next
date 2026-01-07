-- SQL Script to merge duplicate books
-- Run this manually after reviewing the duplicates
--
-- Merge Rules:
-- 1. If one book is a library book (has source_url), keep that one
-- 2. If both are user-created, keep the one with more quotes
-- 3. Move all quotes from the duplicate to the primary book
-- 4. Update user_saves references
-- 5. Delete the duplicate book

-- Step 1: Find potential duplicate books (similar base titles by same first author)
-- Review this query output first before running the merge!
WITH book_base_info AS (
  SELECT
    id,
    title,
    author,
    source_url,
    -- Extract base title (before colon)
    LOWER(TRIM(SPLIT_PART(title, ':', 1))) as base_title,
    -- Extract first author (before comma)
    LOWER(TRIM(SPLIT_PART(author, ',', 1))) as first_author,
    (SELECT COUNT(*) FROM quotes q WHERE q.book_id = books.id) as quote_count,
    (SELECT COUNT(*) FROM user_saves us JOIN quotes q ON us.quote_id = q.id WHERE q.book_id = books.id) as save_count,
    created_at
  FROM books
)
SELECT
  base_title,
  first_author,
  COUNT(*) as book_count,
  array_agg(id ORDER BY (source_url IS NOT NULL) DESC, quote_count DESC) as book_ids,
  array_agg(title ORDER BY (source_url IS NOT NULL) DESC, quote_count DESC) as titles,
  array_agg(source_url IS NOT NULL ORDER BY (source_url IS NOT NULL) DESC, quote_count DESC) as is_library_book,
  array_agg(quote_count ORDER BY (source_url IS NOT NULL) DESC, quote_count DESC) as quote_counts
FROM book_base_info
GROUP BY base_title, first_author
HAVING COUNT(*) > 1;

-- ============================================================
-- MERGE SPECIFIC DUPLICATES
-- After reviewing the query above, run these commands for each duplicate group
-- ============================================================

-- Example: Merge "Nudge" books
-- Primary book (library): 8411af3c-9ed9-4b21-a9b6-d2ca1278bfa2
-- Duplicate book (user): 8cd88c18-2e20-4063-83a8-c133e4dc216b

-- Step 2: Update quotes to point to the primary book
-- UPDATE quotes
-- SET book_id = '8411af3c-9ed9-4b21-a9b6-d2ca1278bfa2'  -- primary book ID
-- WHERE book_id = '8cd88c18-2e20-4063-83a8-c133e4dc216b';  -- duplicate book ID

-- Step 3: Delete the duplicate book (after quotes are moved)
-- DELETE FROM books
-- WHERE id = '8cd88c18-2e20-4063-83a8-c133e4dc216b';  -- duplicate book ID

-- ============================================================
-- AUTOMATED MERGE FUNCTION (for future use)
-- ============================================================

-- Function to merge two books
CREATE OR REPLACE FUNCTION merge_books(
  primary_book_id UUID,
  duplicate_book_id UUID
) RETURNS void AS $$
BEGIN
  -- Move all quotes from duplicate to primary
  UPDATE quotes
  SET book_id = primary_book_id
  WHERE book_id = duplicate_book_id;

  -- Delete the duplicate book
  DELETE FROM books WHERE id = duplicate_book_id;
END;
$$ LANGUAGE plpgsql;

-- Usage:
-- SELECT merge_books(
--   '8411af3c-9ed9-4b21-a9b6-d2ca1278bfa2',  -- primary (library book)
--   '8cd88c18-2e20-4063-83a8-c133e4dc216b'   -- duplicate (user book)
-- );
