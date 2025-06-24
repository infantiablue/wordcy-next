-- Add user quote display settings to profiles table
-- Migration: Add quote display preferences

ALTER TABLE public.profiles 
ADD COLUMN quotes_per_page INTEGER DEFAULT 10 CHECK (quotes_per_page IN (10, 20, 30, 50)),
ADD COLUMN quote_font_size TEXT DEFAULT 'medium' CHECK (quote_font_size IN ('medium', 'large', 'extra-large'));

-- Add comment for documentation
COMMENT ON COLUMN public.profiles.quotes_per_page IS 'Number of quotes to display per page in My Quotes section (10, 20, 30, or 50)';
COMMENT ON COLUMN public.profiles.quote_font_size IS 'Font size for quote display: medium (text-md), large (text-lg), or extra-large (text-xl)';