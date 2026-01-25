import { createServiceClient } from '@/lib/supabase/service'
import { cache } from 'react'
import { DEFAULT_AI_MODEL } from '@/lib/constants/ai-models'

/**
 * Fetch share template from app_config
 * Uses service client to bypass RLS (config is admin-only)
 * Cached per-request for deduplication
 */
export const getShareTemplate = cache(async () => {
  try {
    const service = createServiceClient()
    const { data } = await service
      .from('app_config')
      .select('share_template')
      .limit(1)
      .single()
    return data?.share_template || 'editorial'
  } catch {
    return 'editorial'
  }
})

/**
 * Get configured AI model from app_config
 * @param {SupabaseClient} supabase - Supabase client instance
 * @returns {Promise<string>} AI model ID
 */
export async function getConfiguredAiModel(supabase) {
  try {
    const { data } = await supabase
      .from('app_config')
      .select('ai_model')
      .single()
    return data?.ai_model || DEFAULT_AI_MODEL
  } catch {
    return DEFAULT_AI_MODEL
  }
}
