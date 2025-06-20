-- Create table for crawled quotes from Goodreads
CREATE TABLE IF NOT EXISTS crawled_quotes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  content TEXT NOT NULL,
  author TEXT NOT NULL,
  book_title TEXT NOT NULL,
  book_cover_url TEXT,
  category TEXT NOT NULL,
  goodreads_book_id TEXT,
  isbn TEXT,
  page_number INTEGER,
  rating DECIMAL(3,2),
  publication_year INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create table for crawling sessions/reports
CREATE TABLE IF NOT EXISTS crawling_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, running, completed, failed
  total_books INTEGER DEFAULT 0,
  total_quotes_found INTEGER DEFAULT 0,
  total_quotes_saved INTEGER DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_by UUID REFERENCES auth.users(id)
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_crawled_quotes_category ON crawled_quotes(category);
CREATE INDEX IF NOT EXISTS idx_crawled_quotes_author ON crawled_quotes(author);
CREATE INDEX IF NOT EXISTS idx_crawled_quotes_book_title ON crawled_quotes(book_title);
CREATE INDEX IF NOT EXISTS idx_crawled_quotes_created_at ON crawled_quotes(created_at);
CREATE INDEX IF NOT EXISTS idx_crawling_sessions_status ON crawling_sessions(status);
CREATE INDEX IF NOT EXISTS idx_crawling_sessions_category ON crawling_sessions(category);

-- Add RLS policies
ALTER TABLE crawled_quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE crawling_sessions ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read crawled quotes
CREATE POLICY "Crawled quotes are readable by authenticated users" ON crawled_quotes
FOR SELECT USING (auth.role() = 'authenticated');

-- Only allow admin to manage crawling sessions
CREATE POLICY "Only admin can manage crawling sessions" ON crawling_sessions
FOR ALL USING (auth.email() = 'dangtruong@gmail.com');

-- Only allow admin to insert crawled quotes
CREATE POLICY "Only admin can insert crawled quotes" ON crawled_quotes
FOR INSERT WITH CHECK (auth.email() = 'dangtruong@gmail.com');

-- Allow admin to update crawled quotes
CREATE POLICY "Only admin can update crawled quotes" ON crawled_quotes
FOR UPDATE USING (auth.email() = 'dangtruong@gmail.com');

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = TIMEZONE('utc'::text, NOW());
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_crawled_quotes_updated_at BEFORE UPDATE ON crawled_quotes
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();