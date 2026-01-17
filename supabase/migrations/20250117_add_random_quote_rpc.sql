-- Migration: Add RPC functions for true random quote selection
-- Uses PostgreSQL's ORDER BY random() LIMIT 1 for efficient single-row selection
-- Includes same-book prevention and fallback logic

-- ============================================================================
-- Twitter RPC Function
-- ============================================================================
CREATE OR REPLACE FUNCTION get_random_unposted_quote_twitter(
  p_quote_source TEXT DEFAULT 'both'
)
RETURNS TABLE (
  id UUID,
  content TEXT,
  book_id UUID,
  book_title TEXT,
  author TEXT,
  source TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_last_book_id UUID;
  v_result RECORD;
BEGIN
  -- Get the book_id of the last successful Twitter post
  SELECT tp.book_id INTO v_last_book_id
  FROM twitter_posts tp
  WHERE tp.tweet_id IS NOT NULL
  ORDER BY tp.posted_at DESC
  LIMIT 1;

  -- Try to get a random quote excluding the last posted book
  SELECT
    q.id,
    q.content,
    q.book_id,
    b.title AS book_title,
    b.author,
    COALESCE(q.source, 'user') AS source
  INTO v_result
  FROM quotes q
  JOIN books b ON q.book_id = b.id
  WHERE q.is_public = true
    AND q.posted_to_twitter_at IS NULL
    AND (
      p_quote_source = 'both'
      OR (p_quote_source = 'quotes' AND (q.source IS NULL OR q.source = 'user'))
      OR (p_quote_source = 'crawled' AND q.source = 'crawled')
    )
    AND (v_last_book_id IS NULL OR q.book_id != v_last_book_id)
  ORDER BY random()
  LIMIT 1;

  -- If found, return it
  IF v_result.id IS NOT NULL THEN
    RETURN QUERY SELECT v_result.id, v_result.content, v_result.book_id,
                        v_result.book_title, v_result.author, v_result.source;
    RETURN;
  END IF;

  -- Fallback: allow any book (including last posted)
  IF v_last_book_id IS NOT NULL THEN
    RETURN QUERY
    SELECT
      q.id,
      q.content,
      q.book_id,
      b.title AS book_title,
      b.author,
      COALESCE(q.source, 'user') AS source
    FROM quotes q
    JOIN books b ON q.book_id = b.id
    WHERE q.is_public = true
      AND q.posted_to_twitter_at IS NULL
      AND (
        p_quote_source = 'both'
        OR (p_quote_source = 'quotes' AND (q.source IS NULL OR q.source = 'user'))
        OR (p_quote_source = 'crawled' AND q.source = 'crawled')
      )
    ORDER BY random()
    LIMIT 1;
  END IF;
END;
$$;

-- ============================================================================
-- Pinterest RPC Function
-- ============================================================================
CREATE OR REPLACE FUNCTION get_random_unposted_quote_pinterest(
  p_quote_source TEXT DEFAULT 'both'
)
RETURNS TABLE (
  id UUID,
  content TEXT,
  book_id UUID,
  book_title TEXT,
  author TEXT,
  source TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_last_book_id UUID;
  v_result RECORD;
BEGIN
  -- Get the book_id of the last successful Pinterest post
  SELECT pp.book_id INTO v_last_book_id
  FROM pinterest_posts pp
  WHERE pp.pin_id IS NOT NULL
  ORDER BY pp.posted_at DESC
  LIMIT 1;

  -- Try to get a random quote excluding the last posted book
  SELECT
    q.id,
    q.content,
    q.book_id,
    b.title AS book_title,
    b.author,
    COALESCE(q.source, 'user') AS source
  INTO v_result
  FROM quotes q
  JOIN books b ON q.book_id = b.id
  WHERE q.is_public = true
    AND q.posted_to_pinterest_at IS NULL
    AND (
      p_quote_source = 'both'
      OR (p_quote_source = 'quotes' AND (q.source IS NULL OR q.source = 'user'))
      OR (p_quote_source = 'crawled' AND q.source = 'crawled')
    )
    AND (v_last_book_id IS NULL OR q.book_id != v_last_book_id)
  ORDER BY random()
  LIMIT 1;

  -- If found, return it
  IF v_result.id IS NOT NULL THEN
    RETURN QUERY SELECT v_result.id, v_result.content, v_result.book_id,
                        v_result.book_title, v_result.author, v_result.source;
    RETURN;
  END IF;

  -- Fallback: allow any book (including last posted)
  IF v_last_book_id IS NOT NULL THEN
    RETURN QUERY
    SELECT
      q.id,
      q.content,
      q.book_id,
      b.title AS book_title,
      b.author,
      COALESCE(q.source, 'user') AS source
    FROM quotes q
    JOIN books b ON q.book_id = b.id
    WHERE q.is_public = true
      AND q.posted_to_pinterest_at IS NULL
      AND (
        p_quote_source = 'both'
        OR (p_quote_source = 'quotes' AND (q.source IS NULL OR q.source = 'user'))
        OR (p_quote_source = 'crawled' AND q.source = 'crawled')
      )
    ORDER BY random()
    LIMIT 1;
  END IF;
END;
$$;

-- Comments for documentation
COMMENT ON FUNCTION get_random_unposted_quote_twitter IS 'Returns a random unposted quote for Twitter, excluding the last posted book to prevent consecutive same-book posts';
COMMENT ON FUNCTION get_random_unposted_quote_pinterest IS 'Returns a random unposted quote for Pinterest, excluding the last posted book to prevent consecutive same-book posts';
