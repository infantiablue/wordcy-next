-- Add performance indexes for frequent queries
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'idx_quotes_user_created_at'
  ) THEN
    EXECUTE 'CREATE INDEX idx_quotes_user_created_at ON public.quotes(user_id, created_at DESC)';
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'idx_quotes_is_public_created_at'
  ) THEN
    EXECUTE 'CREATE INDEX idx_quotes_is_public_created_at ON public.quotes(is_public, created_at DESC)';
  END IF;
END$$;

