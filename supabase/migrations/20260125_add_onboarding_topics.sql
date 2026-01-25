-- Migration: Add onboarding topic selection fields to profiles
-- Supports the "Cold Start Fix" feature to pre-fill user collections

-- Add favorite_topics array to store user's selected topics during onboarding
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS favorite_topics JSONB DEFAULT '[]'::jsonb;

-- Track if onboarding quote seeding has been completed
-- Prevents duplicate seeding on subsequent visits
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS onboarding_quotes_seeded BOOLEAN DEFAULT false;

-- Index for querying users by onboarding status (admin analytics)
CREATE INDEX IF NOT EXISTS idx_profiles_onboarding_seeded ON profiles(onboarding_quotes_seeded);

COMMENT ON COLUMN profiles.favorite_topics IS 'User-selected favorite topics from onboarding (array of topic slugs)';
COMMENT ON COLUMN profiles.onboarding_quotes_seeded IS 'Whether the user has received seeded quotes during onboarding';
