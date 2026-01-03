-- Migration: Add Twitter/X posting tracking
-- Adds columns to track which quotes have been posted and a history table

-- Add tracking column to quotes table
ALTER TABLE public.quotes
ADD COLUMN IF NOT EXISTS posted_to_twitter_at TIMESTAMPTZ DEFAULT NULL;

-- Add tracking column to crawled_quotes table
ALTER TABLE public.crawled_quotes
ADD COLUMN IF NOT EXISTS posted_to_twitter_at TIMESTAMPTZ DEFAULT NULL;

-- Create posts history table for logging and debugging
CREATE TABLE IF NOT EXISTS public.twitter_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id UUID NOT NULL,
  quote_source TEXT NOT NULL CHECK (quote_source IN ('quotes', 'crawled_quotes')),
  tweet_id TEXT,
  tweet_url TEXT,
  tweet_content TEXT,
  posted_at TIMESTAMPTZ DEFAULT NOW(),
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for finding posts by quote
CREATE INDEX IF NOT EXISTS idx_twitter_posts_quote_id ON public.twitter_posts(quote_id);

-- Index for finding recent posts
CREATE INDEX IF NOT EXISTS idx_twitter_posts_posted_at ON public.twitter_posts(posted_at DESC);

-- RLS policies for twitter_posts (admin only)
ALTER TABLE public.twitter_posts ENABLE ROW LEVEL SECURITY;

-- No public access - only service role can insert/read
-- This table is managed by the Edge Function using service role key

COMMENT ON TABLE public.twitter_posts IS 'History of quotes posted to Twitter/X by the automated posting system';
COMMENT ON COLUMN public.quotes.posted_to_twitter_at IS 'Timestamp when this quote was posted to Twitter/X';
COMMENT ON COLUMN public.crawled_quotes.posted_to_twitter_at IS 'Timestamp when this quote was posted to Twitter/X';
