-- Add onboarding_completed flag to profiles table
-- This tracks whether user has completed the onboarding flow

ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE;

-- Add comment for documentation
COMMENT ON COLUMN profiles.onboarding_completed IS 'Whether user has completed onboarding (username selection)';

-- Update existing users who have a username to mark them as onboarding completed
UPDATE profiles
SET onboarding_completed = TRUE
WHERE username IS NOT NULL;
