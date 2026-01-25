-- Migration: Add topic categorization to quotes
-- This enables programmatic SEO pages for topics like /topics/love, /topics/wisdom

-- ============================================
-- Part 1: Add categorization columns to quotes
-- ============================================

-- Topics array (e.g., ["love", "wisdom", "life"])
ALTER TABLE quotes
ADD COLUMN IF NOT EXISTS topics JSONB DEFAULT '[]'::jsonb;

-- Primary topic for fast B-tree lookups on topic pages
ALTER TABLE quotes
ADD COLUMN IF NOT EXISTS primary_topic TEXT;

-- Emotions array (e.g., ["inspiration", "hope"])
ALTER TABLE quotes
ADD COLUMN IF NOT EXISTS emotions JSONB DEFAULT '[]'::jsonb;

-- Track when AI categorized this quote
ALTER TABLE quotes
ADD COLUMN IF NOT EXISTS ai_categorized_at TIMESTAMPTZ;

-- ============================================
-- Part 2: Indexes for performance at scale
-- ============================================

-- GIN index for topics array queries (WHERE topics ? 'love')
CREATE INDEX IF NOT EXISTS idx_quotes_topics ON quotes USING GIN (topics);

-- B-tree index for primary_topic (fast lookups for topic pages)
CREATE INDEX IF NOT EXISTS idx_quotes_primary_topic ON quotes (primary_topic);

-- GIN index for emotions array
CREATE INDEX IF NOT EXISTS idx_quotes_emotions ON quotes USING GIN (emotions);

-- ============================================
-- Part 3: Topics reference table
-- ============================================

CREATE TABLE IF NOT EXISTS topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  seo_title TEXT,
  seo_description TEXT,
  quote_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Index for sorting by quote_count
CREATE INDEX IF NOT EXISTS idx_topics_quote_count ON topics (quote_count DESC);

-- ============================================
-- Part 4: Seed initial topics (33 topics)
-- ============================================

INSERT INTO topics (name, slug, description) VALUES
  -- Core themes
  ('Love', 'love', 'Quotes about love, romance, and relationships'),
  ('Life', 'life', 'Quotes about life lessons and living fully'),
  ('Wisdom', 'wisdom', 'Timeless wisdom and philosophical insights'),
  ('Success', 'success', 'Quotes about achievement and success'),
  ('Happiness', 'happiness', 'Quotes about joy and finding happiness'),
  ('Friendship', 'friendship', 'Quotes about friendship and connection'),
  ('Courage', 'courage', 'Quotes about bravery and facing fears'),
  ('Change', 'change', 'Quotes about growth and transformation'),
  ('Hope', 'hope', 'Quotes about hope and optimism'),
  ('Time', 'time', 'Quotes about time and its passage'),
  ('Nature', 'nature', 'Quotes about nature and the natural world'),
  ('Truth', 'truth', 'Quotes about truth and honesty'),
  ('Dreams', 'dreams', 'Quotes about dreams and aspirations'),
  ('Faith', 'faith', 'Quotes about faith and spirituality'),
  -- Personal growth
  ('Motivation', 'motivation', 'Quotes to inspire action and drive'),
  ('Self-Discovery', 'self-discovery', 'Quotes about finding yourself'),
  ('Resilience', 'resilience', 'Quotes about perseverance and bouncing back'),
  ('Mindfulness', 'mindfulness', 'Quotes about presence and awareness'),
  -- Emotions & relationships
  ('Heartbreak', 'heartbreak', 'Quotes about loss, longing, and healing'),
  ('Solitude', 'solitude', 'Quotes about being alone and self-reflection'),
  ('Family', 'family', 'Quotes about family bonds and home'),
  ('Gratitude', 'gratitude', 'Quotes about thankfulness and appreciation'),
  -- Philosophy
  ('Stoicism', 'stoicism', 'Stoic philosophy and ancient wisdom'),
  ('Freedom', 'freedom', 'Quotes about liberty and independence'),
  ('Purpose', 'purpose', 'Quotes about meaning and life purpose'),
  ('Knowledge', 'knowledge', 'Quotes about learning and education'),
  -- Creativity & beauty
  ('Creativity', 'creativity', 'Quotes about imagination and artistic expression'),
  ('Beauty', 'beauty', 'Quotes about beauty in all its forms'),
  ('Books', 'books', 'Quotes about reading and literature'),
  ('Writing', 'writing', 'Quotes about the craft of writing'),
  -- Adventure & action
  ('Adventure', 'adventure', 'Quotes about exploration and taking risks'),
  ('Work', 'work', 'Quotes about career, effort, and dedication'),
  ('Leadership', 'leadership', 'Quotes about leading and influence')
ON CONFLICT (slug) DO NOTHING;

-- ============================================
-- Part 5: Function to update topic counts
-- ============================================

-- Function to refresh all topic counts
CREATE OR REPLACE FUNCTION refresh_topic_counts()
RETURNS void AS $$
BEGIN
  UPDATE topics t
  SET quote_count = (
    SELECT COUNT(*)
    FROM quotes q
    WHERE q.primary_topic = t.slug
  ),
  updated_at = now();
END;
$$ LANGUAGE plpgsql;

-- Trigger function to update single topic count
CREATE OR REPLACE FUNCTION update_single_topic_count()
RETURNS TRIGGER AS $$
BEGIN
  -- Update old topic count if changed
  IF TG_OP = 'UPDATE' AND OLD.primary_topic IS DISTINCT FROM NEW.primary_topic THEN
    IF OLD.primary_topic IS NOT NULL THEN
      UPDATE topics SET
        quote_count = quote_count - 1,
        updated_at = now()
      WHERE slug = OLD.primary_topic;
    END IF;
  END IF;

  -- Update new topic count
  IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND OLD.primary_topic IS DISTINCT FROM NEW.primary_topic) THEN
    IF NEW.primary_topic IS NOT NULL THEN
      UPDATE topics SET
        quote_count = quote_count + 1,
        updated_at = now()
      WHERE slug = NEW.primary_topic;
    END IF;
  END IF;

  -- Handle delete
  IF TG_OP = 'DELETE' AND OLD.primary_topic IS NOT NULL THEN
    UPDATE topics SET
      quote_count = quote_count - 1,
      updated_at = now()
    WHERE slug = OLD.primary_topic;
    RETURN OLD;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic count updates
DROP TRIGGER IF EXISTS trigger_update_topic_count ON quotes;
CREATE TRIGGER trigger_update_topic_count
AFTER INSERT OR UPDATE OF primary_topic OR DELETE ON quotes
FOR EACH ROW
EXECUTE FUNCTION update_single_topic_count();

-- ============================================
-- Part 6: RLS Policies for topics table
-- ============================================

-- Enable RLS
ALTER TABLE topics ENABLE ROW LEVEL SECURITY;

-- Everyone can read topics
CREATE POLICY "Topics are viewable by everyone"
ON topics FOR SELECT
USING (true);

-- Only service role can modify topics (via admin API)
-- No INSERT/UPDATE/DELETE policies for authenticated users
