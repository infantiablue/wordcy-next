-- Add explore quotes count setting to profiles table
-- This controls how many random quotes are displayed on the Explore page

ALTER TABLE public.profiles
ADD COLUMN explore_quotes_count INTEGER DEFAULT 10
CHECK (explore_quotes_count IN (10, 20));

COMMENT ON COLUMN public.profiles.explore_quotes_count IS
'Number of random quotes to display on Explore page (10 or 20)';
