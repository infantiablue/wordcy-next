-- Migration: Add RPC functions for explore page random quotes
-- Uses PostgreSQL's ORDER BY random() for true randomness
-- Includes book diversity using window functions

-- ============================================================================
-- Explore Page Random Quotes RPC
-- Returns multiple random quotes with book diversity
-- ============================================================================
CREATE OR REPLACE FUNCTION get_random_explore_quotes(
  p_limit INT DEFAULT 10,
  p_category TEXT DEFAULT NULL,
  p_content_search TEXT DEFAULT NULL,
  p_author_search TEXT DEFAULT NULL,
  p_book_search TEXT DEFAULT NULL,
  p_diverse_books BOOLEAN DEFAULT TRUE
)
RETURNS TABLE (
  id UUID,
  content TEXT,
  page_number INT,
  category TEXT,
  save_count INT,
  like_count INT,
  created_at TIMESTAMPTZ,
  book_id UUID,
  book_title TEXT,
  book_author TEXT,
  book_cover_url TEXT,
  book_thumbnail_url TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF p_diverse_books THEN
    -- One quote per book for diversity, then randomize
    RETURN QUERY
    WITH ranked AS (
      SELECT
        q.id, q.content, q.page_number, q.category,
        q.save_count, q.like_count, q.created_at,
        b.id AS book_id, b.title AS book_title, b.author AS book_author,
        b.cover_url AS book_cover_url, b.thumbnail_url AS book_thumbnail_url,
        ROW_NUMBER() OVER (PARTITION BY q.book_id ORDER BY random()) AS rn
      FROM quotes q
      JOIN books b ON q.book_id = b.id
      WHERE q.source = 'crawled'
        AND (p_category IS NULL OR q.category = p_category)
        AND (p_content_search IS NULL OR q.content ILIKE '%' || p_content_search || '%')
        AND (p_author_search IS NULL OR b.author ILIKE '%' || p_author_search || '%')
        AND (p_book_search IS NULL OR b.title ILIKE '%' || p_book_search || '%')
    )
    SELECT ranked.id, ranked.content, ranked.page_number, ranked.category,
           ranked.save_count, ranked.like_count, ranked.created_at,
           ranked.book_id, ranked.book_title, ranked.book_author,
           ranked.book_cover_url, ranked.book_thumbnail_url
    FROM ranked
    WHERE rn = 1
    ORDER BY random()
    LIMIT p_limit;
  ELSE
    -- Pure random without diversity constraint
    RETURN QUERY
    SELECT
      q.id, q.content, q.page_number, q.category,
      q.save_count, q.like_count, q.created_at,
      b.id AS book_id, b.title AS book_title, b.author AS book_author,
      b.cover_url AS book_cover_url, b.thumbnail_url AS book_thumbnail_url
    FROM quotes q
    JOIN books b ON q.book_id = b.id
    WHERE q.source = 'crawled'
      AND (p_category IS NULL OR q.category = p_category)
      AND (p_content_search IS NULL OR q.content ILIKE '%' || p_content_search || '%')
      AND (p_author_search IS NULL OR b.author ILIKE '%' || p_author_search || '%')
      AND (p_book_search IS NULL OR b.title ILIKE '%' || p_book_search || '%')
    ORDER BY random()
    LIMIT p_limit;
  END IF;
END;
$$;

-- ============================================================================
-- Zen Mode Random Quote RPC
-- Returns single random quote for immersive reading
-- ============================================================================
CREATE OR REPLACE FUNCTION get_random_zen_quote(
  p_source TEXT DEFAULT 'all',
  p_user_id UUID DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  content TEXT,
  page_number INT,
  book_title TEXT,
  book_author TEXT,
  book_cover_url TEXT,
  quote_source TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF p_source = 'personal' AND p_user_id IS NOT NULL THEN
    -- Personal quotes only
    RETURN QUERY
    SELECT q.id, q.content, q.page_number,
           b.title, b.author, b.cover_url,
           'personal'::TEXT
    FROM quotes q
    JOIN books b ON q.book_id = b.id
    WHERE q.user_id = p_user_id
    ORDER BY random()
    LIMIT 1;
  ELSIF p_source = 'explore' THEN
    -- Explore (crawled) quotes only
    RETURN QUERY
    SELECT q.id, q.content, q.page_number,
           b.title, b.author, b.cover_url,
           'explore'::TEXT
    FROM quotes q
    JOIN books b ON q.book_id = b.id
    WHERE q.source = 'crawled'
    ORDER BY random()
    LIMIT 1;
  ELSE
    -- 'all': randomly pick from both pools
    RETURN QUERY
    SELECT * FROM (
      (SELECT q.id, q.content, q.page_number,
              b.title, b.author, b.cover_url,
              'personal'::TEXT
       FROM quotes q
       JOIN books b ON q.book_id = b.id
       WHERE q.user_id = p_user_id
       ORDER BY random()
       LIMIT 1)
      UNION ALL
      (SELECT q.id, q.content, q.page_number,
              b.title, b.author, b.cover_url,
              'explore'::TEXT
       FROM quotes q
       JOIN books b ON q.book_id = b.id
       WHERE q.source = 'crawled'
       ORDER BY random()
       LIMIT 1)
    ) combined
    ORDER BY random()
    LIMIT 1;
  END IF;
END;
$$;

-- Comments for documentation
COMMENT ON FUNCTION get_random_explore_quotes IS 'Returns random crawled quotes with optional book diversity and filtering. Uses true PostgreSQL random() for randomness.';
COMMENT ON FUNCTION get_random_zen_quote IS 'Returns a single random quote for Zen mode. Supports personal, explore, or all sources.';
