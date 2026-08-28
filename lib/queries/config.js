import { createServiceClient } from '@/lib/supabase/service'
import { cache } from 'react'
import { DEFAULT_AI_MODEL, DEFAULT_REASONING_EFFORT } from '@/lib/constants/ai-models'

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
  const { model } = await getConfiguredAiSettings(supabase)
  return model
}

export async function getConfiguredAiSettings(supabase) {
  try {
    const { data, error } = await supabase
      .from('app_config')
      .select('ai_model, ai_reasoning_effort')
      .single()

    if (error?.code === 'PGRST204') {
      const { data: legacyData } = await supabase
        .from('app_config')
        .select('ai_model')
        .single()
      return {
        model: legacyData?.ai_model || DEFAULT_AI_MODEL,
        reasoningEffort: DEFAULT_REASONING_EFFORT,
      }
    }

    if (error) throw error

    return {
      model: data?.ai_model || DEFAULT_AI_MODEL,
      reasoningEffort: data?.ai_reasoning_effort || DEFAULT_REASONING_EFFORT,
    }
  } catch {
    return { model: DEFAULT_AI_MODEL, reasoningEffort: DEFAULT_REASONING_EFFORT }
  }
}
