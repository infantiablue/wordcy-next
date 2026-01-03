-- Migration: Add Twitter/X posting configuration table
-- Single-row config pattern for admin settings

CREATE TABLE IF NOT EXISTS public.twitter_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enabled BOOLEAN DEFAULT false,
  schedule_times JSONB DEFAULT '["08:00", "12:00", "17:00", "21:00"]'::jsonb,
  quote_source TEXT DEFAULT 'both' CHECK (quote_source IN ('quotes', 'crawled_quotes', 'both')),
  timezone TEXT DEFAULT 'Asia/Ho_Chi_Minh',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS (admin only via service role)
ALTER TABLE public.twitter_config ENABLE ROW LEVEL SECURITY;

-- Insert default config row
INSERT INTO public.twitter_config (id, enabled, quote_source)
VALUES (gen_random_uuid(), false, 'both')
ON CONFLICT DO NOTHING;

-- Create trigger to update updated_at
CREATE OR REPLACE FUNCTION update_twitter_config_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER twitter_config_updated_at
  BEFORE UPDATE ON public.twitter_config
  FOR EACH ROW
  EXECUTE FUNCTION update_twitter_config_updated_at();

COMMENT ON TABLE public.twitter_config IS 'Configuration for automated Twitter/X posting (single row)';
COMMENT ON COLUMN public.twitter_config.enabled IS 'Whether auto-posting is enabled';
COMMENT ON COLUMN public.twitter_config.schedule_times IS 'Array of times (HH:MM) when posts should be made';
COMMENT ON COLUMN public.twitter_config.quote_source IS 'Which quotes to post: quotes, crawled_quotes, or both';
COMMENT ON COLUMN public.twitter_config.timezone IS 'Timezone for schedule times';
