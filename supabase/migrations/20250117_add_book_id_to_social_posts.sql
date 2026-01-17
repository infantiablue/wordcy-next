-- Migration: Add book_id tracking to social posting tables
-- This enables preventing consecutive posts from the same book

-- Add book_id column to twitter_posts for tracking which book each post came from
ALTER TABLE public.twitter_posts
ADD COLUMN IF NOT EXISTS book_id UUID REFERENCES public.books(id);

-- Add book_id column to pinterest_posts for tracking which book each post came from
ALTER TABLE public.pinterest_posts
ADD COLUMN IF NOT EXISTS book_id UUID REFERENCES public.books(id);

-- Composite indexes optimized for "get last posted book" query pattern
-- Query: SELECT book_id ... WHERE tweet_id IS NOT NULL ORDER BY posted_at DESC LIMIT 1
CREATE INDEX IF NOT EXISTS idx_twitter_posts_last_book
  ON public.twitter_posts(posted_at DESC, book_id)
  WHERE tweet_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_pinterest_posts_last_book
  ON public.pinterest_posts(posted_at DESC, book_id)
  WHERE pin_id IS NOT NULL;

-- Comments for documentation
COMMENT ON COLUMN public.twitter_posts.book_id IS 'Book ID of the posted quote, used to prevent consecutive posts from the same book';
COMMENT ON COLUMN public.pinterest_posts.book_id IS 'Book ID of the posted quote, used to prevent consecutive posts from the same book';
