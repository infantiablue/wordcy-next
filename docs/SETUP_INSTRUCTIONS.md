# Setup Instructions for Quote Crawling System

## Database Setup

To enable the quote crawling system, you need to run the following SQL commands in your Supabase SQL editor:

### 1. Create Tables

```sql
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
  status TEXT NOT NULL DEFAULT 'pending',
  total_books INTEGER DEFAULT 0,
  total_quotes_found INTEGER DEFAULT 0,
  total_quotes_saved INTEGER DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_by UUID REFERENCES auth.users(id)
);
```

### 2. Create Indexes

```sql
-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_crawled_quotes_category ON crawled_quotes(category);
CREATE INDEX IF NOT EXISTS idx_crawled_quotes_author ON crawled_quotes(author);
CREATE INDEX IF NOT EXISTS idx_crawled_quotes_book_title ON crawled_quotes(book_title);
CREATE INDEX IF NOT EXISTS idx_crawled_quotes_created_at ON crawled_quotes(created_at);
CREATE INDEX IF NOT EXISTS idx_crawling_sessions_status ON crawling_sessions(status);
CREATE INDEX IF NOT EXISTS idx_crawling_sessions_category ON crawling_sessions(category);
```

### 3. Enable RLS and Create Policies

```sql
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
```

### 4. Create Update Trigger

```sql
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
```

### 5. Insert Sample Data (Optional)

```sql
-- Insert sample crawled quotes for testing
INSERT INTO crawled_quotes (content, author, book_title, category, book_cover_url) VALUES
('The only way to do great work is to love what you do.', 'Steve Jobs', 'Steve Jobs', 'Biography', 'https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1511288482i/11084145.jpg'),
('Be proactive. Take responsibility for your life.', 'Stephen R. Covey', 'The 7 Habits of Highly Effective People', 'Business', 'https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1421842784i/36072.jpg'),
('Whatever the mind can conceive and believe, it can achieve.', 'Napoleon Hill', 'Think and Grow Rich', 'Business', 'https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1463241782i/30186948.jpg'),
('Good is the enemy of great.', 'Jim Collins', 'Good to Great', 'Business', 'https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1546097703i/76865.jpg'),
('The only way to win is to learn faster than anyone else.', 'Eric Ries', 'The Lean Startup', 'Business', 'https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1333576876i/10127019.jpg'),
('Focus on being productive instead of busy.', 'Tim Ferriss', 'The 4-Hour Workweek', 'Business', 'https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1442880845i/368593.jpg'),
('It is not the strongest of the species that survives, nor the most intelligent, but the one most responsive to change.', 'Charles Darwin', 'On the Origin of Species', 'Science', 'https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1375131171i/375.jpg'),
('Two things are infinite: the universe and human stupidity; and I''m not sure about the universe.', 'Albert Einstein', 'The Ultimate Quotable Einstein', 'Science', 'https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1349048616i/1350252.jpg'),
('We are what we repeatedly do. Excellence, then, is not an act, but a habit.', 'Aristotle', 'Nicomachean Ethics', 'Philosophy', 'https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1348532414i/139069.jpg'),
('The unexamined life is not worth living.', 'Plato', 'The Republic', 'Philosophy', 'https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1546120308i/30289.jpg');
```

## Environment Variables (Optional)

To enable full functionality with real database operations, add this to your `.env.local`:

```
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

You can find this key in your Supabase dashboard under Settings > API.

## How It Works

1. **Admin Interface**: Only accessible to `dangtruong@gmail.com`
2. **Quote Crawling**: Mock implementation that simulates crawling from Goodreads
3. **Database Storage**: Crawled quotes are stored with book covers uploaded to Supabase storage
4. **User Interface**: Enhanced Explore section allows users to discover and save crawled quotes
5. **Filtering**: Users can filter by category, author, or search across all quotes

The system is designed to be easily extended with real web scraping functionality.