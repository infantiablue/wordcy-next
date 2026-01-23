-- Auth events table for tracking signup/login attempts and errors
CREATE TABLE IF NOT EXISTS auth_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  event_type TEXT NOT NULL,  -- 'signup_attempt', 'signup_success', 'signup_error', 'login_attempt', 'login_success', 'login_error', 'callback_error'
  provider TEXT,             -- 'google', 'x', 'email'
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  email TEXT,
  error_message TEXT,
  error_code TEXT,
  user_agent TEXT,
  ip_address TEXT,
  metadata JSONB DEFAULT '{}'
);

-- Index for querying recent events
CREATE INDEX IF NOT EXISTS idx_auth_events_created_at ON auth_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_events_event_type ON auth_events(event_type);

-- Enable RLS
ALTER TABLE auth_events ENABLE ROW LEVEL SECURITY;

-- Service role can insert (for server-side logging)
CREATE POLICY "Service role can insert auth events"
  ON auth_events FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Service role can select (for admin queries via service client)
CREATE POLICY "Service role can read auth events"
  ON auth_events FOR SELECT
  TO service_role
  USING (true);

-- Comment for documentation
COMMENT ON TABLE auth_events IS 'Tracks authentication events for monitoring and debugging';
COMMENT ON COLUMN auth_events.event_type IS 'Type of auth event: signup_attempt, signup_success, signup_error, login_attempt, login_success, login_error, callback_error';
