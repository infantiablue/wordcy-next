-- Add case-insensitive dedup constraints for books and quotes
-- NOTE: If you already have duplicates, this migration will fail.
-- Resolve duplicates before applying or run in a maintenance window.

-- Books: prevent duplicates by title+author (case-insensitive)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'uniq_books_title_author_ci'
  ) THEN
    EXECUTE 'CREATE UNIQUE INDEX uniq_books_title_author_ci ON public.books (LOWER(title), LOWER(author))';
  END IF;
END$$;

-- Quotes: prevent duplicates per user/book/content (case/space-insensitive)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'uniq_quotes_user_book_content_ci'
  ) THEN
    EXECUTE 'CREATE UNIQUE INDEX uniq_quotes_user_book_content_ci ON public.quotes (user_id, book_id, md5(TRIM(LOWER(content))))';
  END IF;
END$$;

