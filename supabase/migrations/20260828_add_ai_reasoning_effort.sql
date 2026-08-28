ALTER TABLE public.app_config
ADD COLUMN IF NOT EXISTS ai_reasoning_effort TEXT NOT NULL DEFAULT 'medium'
CHECK (ai_reasoning_effort IN ('low', 'medium', 'high', 'xhigh'));
