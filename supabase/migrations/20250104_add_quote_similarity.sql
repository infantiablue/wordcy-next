-- Migration: Add quote similarity search capabilities
-- Uses pg_trgm extension for fuzzy text matching

-- Enable pg_trgm extension for trigram similarity
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Add normalized content column for similarity matching
-- This is a generated column that normalizes content for consistent matching
-- Removes punctuation and collapses whitespace for better similarity scores
ALTER TABLE quotes
ADD COLUMN IF NOT EXISTS content_normalized TEXT
GENERATED ALWAYS AS (
  LOWER(REGEXP_REPLACE(
    REGEXP_REPLACE(content, '[^\w\s]', '', 'g'),
    '\s+', ' ', 'g'
  ))
) STORED;

-- GIN index for trigram similarity on normalized content
-- Significantly faster for similarity queries using % operator
CREATE INDEX IF NOT EXISTS idx_quotes_content_trgm
ON quotes USING GIN (content_normalized gin_trgm_ops);

-- Function to find similar quotes with configurable threshold
-- Returns quotes sorted by: same book > own quotes > similarity score
CREATE OR REPLACE FUNCTION find_similar_quotes(
  p_content TEXT,
  p_book_id UUID DEFAULT NULL,
  p_user_id UUID DEFAULT NULL,
  p_threshold FLOAT DEFAULT 0.3,
  p_limit INT DEFAULT 10
)
RETURNS TABLE (
  id UUID,
  content TEXT,
  similarity_score FLOAT,
  book_id UUID,
  book_title TEXT,
  book_author TEXT,
  book_cover_url TEXT,
  user_id UUID,
  source TEXT,
  save_count INT,
  is_public BOOLEAN
) AS $$
DECLARE
  v_normalized TEXT;
BEGIN
  -- Normalize input content (same logic as generated column)
  v_normalized := LOWER(REGEXP_REPLACE(
    REGEXP_REPLACE(p_content, '[^\w\s]', '', 'g'),
    '\s+', ' ', 'g'
  ));

  -- Return empty if content is too short
  IF LENGTH(v_normalized) < 10 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    q.id,
    q.content,
    similarity(q.content_normalized, v_normalized)::FLOAT AS similarity_score,
    q.book_id,
    b.title AS book_title,
    b.author AS book_author,
    b.cover_url AS book_cover_url,
    q.user_id,
    q.source,
    COALESCE(q.save_count, 0)::INT AS save_count,
    q.is_public
  FROM quotes q
  JOIN books b ON b.id = q.book_id
  WHERE
    -- Trigram similarity threshold (uses GIN index)
    q.content_normalized % v_normalized
    AND similarity(q.content_normalized, v_normalized) >= p_threshold
    -- Only search public quotes OR user's own quotes
    AND (q.is_public = true OR q.user_id = p_user_id)
  ORDER BY
    -- Prioritize: exact book match > user's own quotes > similarity score
    CASE WHEN q.book_id = p_book_id THEN 0 ELSE 1 END,
    CASE WHEN q.user_id = p_user_id THEN 0 ELSE 1 END,
    similarity(q.content_normalized, v_normalized) DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql STABLE;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION find_similar_quotes TO authenticated;

-- Comment for documentation
COMMENT ON FUNCTION find_similar_quotes IS 'Find quotes similar to given content using trigram matching. Returns quotes sorted by relevance (same book, own quotes, similarity).';
