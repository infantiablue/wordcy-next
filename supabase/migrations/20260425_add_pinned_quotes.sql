ALTER TABLE profiles ADD COLUMN IF NOT EXISTS pinned_quotes uuid[] DEFAULT '{}'::uuid[];
