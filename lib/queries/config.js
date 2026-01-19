import { createServiceClient } from '@/lib/supabase/service'
import { cache } from 'react'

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
