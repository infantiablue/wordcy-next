-- Migration: Fix issues from code review
-- 1. Add SQL injection protection (escape ILIKE special characters)
-- 2. Add missing indexes for performance
-- 3. Consolidate Twitter/Pinterest RPCs into single parameterized function (DRY)

-- ============================================================================
-- Helper function to escape ILIKE special characters
-- Prevents SQL injection via %, _, \ in search parameters
-- ============================================================================
CREATE OR REPLACE FUNCTION escape_ilike_pattern(p_input TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT replace(replace(replace(p_input, '\', '\\'), '%', '\%'), '_', '\_');
$$;

COMMENT ON FUNCTION escape_ilike_pattern IS 'Escapes special characters (%, _, \) for safe use in ILIKE patterns';

-- ============================================================================
-- Performance indexes for quotes table
-- ============================================================================

-- Index for filtering crawled quotes (used by explore page RPC)
CREATE INDEX IF NOT EXISTS idx_quotes_source_crawled
  ON quotes(source, book_id)
  WHERE source = 'crawled';

-- Partial indexes for unposted quote queries (used by social posting RPCs)
CREATE INDEX IF NOT EXISTS idx_quotes_unposted_twitter
  ON quotes(is_public, book_id)
  WHERE posted_to_twitter_at IS NULL AND is_public = true;

CREATE INDEX IF NOT EXISTS idx_quotes_unposted_pinterest
  ON quotes(is_public, book_id)
  WHERE posted_to_pinterest_at IS NULL AND is_public = true;

-- ============================================================================
-- Updated Explore RPC with SQL injection protection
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
DECLARE
  v_content_pattern TEXT;
  v_author_pattern TEXT;
  v_book_pattern TEXT;
BEGIN
  -- Escape ILIKE special characters to prevent SQL injection
  v_content_pattern := CASE WHEN p_content_search IS NOT NULL
    THEN '%' || escape_ilike_pattern(p_content_search) || '%'
    ELSE NULL END;
  v_author_pattern := CASE WHEN p_author_search IS NOT NULL
    THEN '%' || escape_ilike_pattern(p_author_search) || '%'
    ELSE NULL END;
  v_book_pattern := CASE WHEN p_book_search IS NOT NULL
    THEN '%' || escape_ilike_pattern(p_book_search) || '%'
    ELSE NULL END;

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
        AND (v_content_pattern IS NULL OR q.content ILIKE v_content_pattern)
        AND (v_author_pattern IS NULL OR b.author ILIKE v_author_pattern)
        AND (v_book_pattern IS NULL OR b.title ILIKE v_book_pattern)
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
      AND (v_content_pattern IS NULL OR q.content ILIKE v_content_pattern)
      AND (v_author_pattern IS NULL OR b.author ILIKE v_author_pattern)
      AND (v_book_pattern IS NULL OR b.title ILIKE v_book_pattern)
    ORDER BY random()
    LIMIT p_limit;
  END IF;
END;
$$;

-- ============================================================================
-- Unified Social Posting RPC (DRY - single function for both platforms)
-- Replaces duplicate get_random_unposted_quote_twitter/pinterest functions
-- ============================================================================
CREATE OR REPLACE FUNCTION get_random_unposted_quote(
  p_platform TEXT,  -- 'twitter' or 'pinterest'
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
  v_posted_column TEXT;
BEGIN
  -- Validate platform parameter
  IF p_platform NOT IN ('twitter', 'pinterest') THEN
    RAISE EXCEPTION 'Invalid platform: %. Must be twitter or pinterest', p_platform;
  END IF;

  -- Get the book_id of the last successful post for the platform
  IF p_platform = 'twitter' THEN
    SELECT tp.book_id INTO v_last_book_id
    FROM twitter_posts tp
    WHERE tp.tweet_id IS NOT NULL
    ORDER BY tp.posted_at DESC
    LIMIT 1;
  ELSE
    SELECT pp.book_id INTO v_last_book_id
    FROM pinterest_posts pp
    WHERE pp.pin_id IS NOT NULL
    ORDER BY pp.posted_at DESC
    LIMIT 1;
  END IF;

  -- Try to get a random quote excluding the last posted book
  -- Use dynamic check for posted_at column based on platform
  IF p_platform = 'twitter' THEN
    SELECT
      q.id, q.content, q.book_id,
      b.title AS book_title, b.author,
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
  ELSE
    SELECT
      q.id, q.content, q.book_id,
      b.title AS book_title, b.author,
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
  END IF;

  -- If found, return it
  IF v_result.id IS NOT NULL THEN
    RETURN QUERY SELECT v_result.id, v_result.content, v_result.book_id,
                        v_result.book_title, v_result.author, v_result.source;
    RETURN;
  END IF;

  -- Fallback: allow any book (including last posted)
  IF v_last_book_id IS NOT NULL THEN
    IF p_platform = 'twitter' THEN
      RETURN QUERY
      SELECT
        q.id, q.content, q.book_id,
        b.title AS book_title, b.author,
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
    ELSE
      RETURN QUERY
      SELECT
        q.id, q.content, q.book_id,
        b.title AS book_title, b.author,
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
  END IF;
END;
$$;

COMMENT ON FUNCTION get_random_unposted_quote IS 'Unified RPC for social posting. Returns a random unposted quote, excluding last posted book. Platform: twitter or pinterest';

-- ============================================================================
-- Update platform-specific functions to use unified RPC (backward compatibility)
-- These are thin wrappers to avoid breaking existing Edge Function calls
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
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT * FROM get_random_unposted_quote('twitter', p_quote_source);
$$;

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
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT * FROM get_random_unposted_quote('pinterest', p_quote_source);
$$;

-- Update comments
COMMENT ON FUNCTION get_random_unposted_quote_twitter IS 'Wrapper for get_random_unposted_quote(twitter). Returns a random unposted quote for Twitter.';
COMMENT ON FUNCTION get_random_unposted_quote_pinterest IS 'Wrapper for get_random_unposted_quote(pinterest). Returns a random unposted quote for Pinterest.';
