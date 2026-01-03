-- Enable required extensions for scheduled posting
-- pg_cron: for scheduling jobs
-- pg_net: for making HTTP requests to Edge Functions

-- Enable pg_net extension (for HTTP requests)
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- Enable pg_cron extension (for scheduling)
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;

-- Grant usage to postgres role
GRANT USAGE ON SCHEMA cron TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cron TO postgres;

-- Function to check if current time matches any scheduled posting time
-- and trigger the Edge Function if it does
CREATE OR REPLACE FUNCTION public.check_and_post_scheduled_tweet()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  config_record RECORD;
  current_time_str TEXT;
  schedule_time TEXT;
  should_post BOOLEAN := FALSE;
  edge_function_url TEXT;
  service_role_key TEXT;
BEGIN
  -- Get config record
  SELECT * INTO config_record
  FROM twitter_config
  LIMIT 1;

  -- Exit if auto-posting is disabled
  IF config_record IS NULL OR NOT config_record.enabled THEN
    RAISE NOTICE 'Auto-posting is disabled';
    RETURN;
  END IF;

  -- Get current time in the configured timezone, formatted as HH:MM
  current_time_str := TO_CHAR(
    NOW() AT TIME ZONE COALESCE(config_record.timezone, 'Asia/Ho_Chi_Minh'),
    'HH24:MI'
  );

  -- Check if current time (within 15 min window) matches any scheduled time
  FOR schedule_time IN
    SELECT jsonb_array_elements_text(config_record.schedule_times)
  LOOP
    -- Compare hours and check if minutes are within range
    IF (
      EXTRACT(HOUR FROM current_time_str::TIME) = EXTRACT(HOUR FROM schedule_time::TIME)
      AND ABS(EXTRACT(MINUTE FROM current_time_str::TIME) - EXTRACT(MINUTE FROM schedule_time::TIME)) <= 15
    ) THEN
      should_post := TRUE;
      EXIT;
    END IF;
  END LOOP;

  IF NOT should_post THEN
    RAISE NOTICE 'No scheduled post for current time: %', current_time_str;
    RETURN;
  END IF;

  -- Check if we already posted in the last 30 minutes to avoid duplicates
  IF EXISTS (
    SELECT 1 FROM twitter_posts
    WHERE posted_at > NOW() - INTERVAL '30 minutes'
    AND tweet_id IS NOT NULL
  ) THEN
    RAISE NOTICE 'Already posted within last 30 minutes, skipping';
    RETURN;
  END IF;

  -- Get the Edge Function URL and service role key from vault secrets
  SELECT decrypted_secret INTO edge_function_url
  FROM vault.decrypted_secrets
  WHERE name = 'supabase_url';

  SELECT decrypted_secret INTO service_role_key
  FROM vault.decrypted_secrets
  WHERE name = 'service_role_key';

  -- If settings are not configured, log and return
  IF edge_function_url IS NULL OR service_role_key IS NULL THEN
    RAISE NOTICE 'Edge function URL or service role key not configured in vault';
    RETURN;
  END IF;

  -- Call the Edge Function using pg_net
  PERFORM net.http_post(
    url := edge_function_url || '/functions/v1/post-random-quote',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || service_role_key
    ),
    body := '{}'::jsonb
  );

  RAISE NOTICE 'Triggered scheduled tweet post at %', current_time_str;
END;
$$;

-- Create the cron job to run every 30 minutes
-- This checks if it's time to post based on the schedule_times config
SELECT cron.schedule(
  'twitter-scheduled-post',
  '*/30 * * * *',
  $$SELECT public.check_and_post_scheduled_tweet()$$
);

-- Add comment for documentation
COMMENT ON FUNCTION public.check_and_post_scheduled_tweet() IS
'Checks if current time matches any configured schedule times and triggers the post-random-quote Edge Function. Runs every 30 minutes via pg_cron.';

-- NOTE: You must add the service_role_key to vault secrets manually:
-- SELECT vault.create_secret('your-service-role-key-here', 'service_role_key', 'Supabase service role key for Edge Function auth');
