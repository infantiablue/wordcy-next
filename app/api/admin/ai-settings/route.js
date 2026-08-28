import { NextResponse } from 'next/server'
import { verifyAdminAccess } from '@/lib/admin'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { DEFAULT_AI_MODEL, DEFAULT_REASONING_EFFORT, isValidModel, isValidReasoningEffort } from '@/lib/constants/ai-models'

/**
 * GET /api/admin/ai-settings
 * Get current AI model configuration
 */
export async function GET() {
  const { authorized } = await verifyAdminAccess(createClient)
  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const supabase = createServiceClient()

    const { data, error } = await supabase
      .from('app_config')
      .select('ai_model, ai_reasoning_effort')
      .single()

    if (error?.code === 'PGRST204') {
      const { data: legacyData, error: legacyError } = await supabase
        .from('app_config')
        .select('ai_model')
        .single()

      if (!legacyError) {
        return NextResponse.json({
          model: legacyData?.ai_model || DEFAULT_AI_MODEL,
          reasoningEffort: DEFAULT_REASONING_EFFORT,
          reasoningEffortSupported: false,
        })
      }
    }

    if (error) {
      console.error('Error fetching AI settings:', error)
      return NextResponse.json(
        { model: DEFAULT_AI_MODEL, reasoningEffort: DEFAULT_REASONING_EFFORT, reasoningEffortSupported: false },
        { status: 200 }
      )
    }

    return NextResponse.json({
      model: data?.ai_model || DEFAULT_AI_MODEL,
      reasoningEffort: data?.ai_reasoning_effort || DEFAULT_REASONING_EFFORT,
      reasoningEffortSupported: true,
    })
  } catch (error) {
    console.error('Error in AI settings GET:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * PUT /api/admin/ai-settings
 * Update AI model configuration
 * Body: { model: string, reasoningEffort: string }
 */
export async function PUT(request) {
  const { authorized } = await verifyAdminAccess(createClient)
  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { model, reasoningEffort = DEFAULT_REASONING_EFFORT } = await request.json()

    if (!model) {
      return NextResponse.json({ error: 'Model is required' }, { status: 400 })
    }

    if (!isValidModel(model)) {
      return NextResponse.json({ error: 'Invalid model' }, { status: 400 })
    }

    if (!isValidReasoningEffort(reasoningEffort)) {
      return NextResponse.json({ error: 'Invalid reasoning effort' }, { status: 400 })
    }

    const supabase = createServiceClient()

    // app_config is a singleton table, update the first (only) row
    let reasoningEffortSupported = true
    let { error } = await supabase
      .from('app_config')
      .update({
        ai_model: model,
        ai_reasoning_effort: reasoningEffort,
        updated_at: new Date().toISOString(),
      })
      .not('id', 'is', null) // Match any row (singleton pattern)

    if (error?.code === 'PGRST204') {
      reasoningEffortSupported = false
      const { error: legacyError } = await supabase
        .from('app_config')
        .update({
          ai_model: model,
          updated_at: new Date().toISOString(),
        })
        .not('id', 'is', null)

      error = legacyError
    }

    if (error) {
      console.error('Error updating AI settings:', error)
      return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      model,
      reasoningEffort: reasoningEffortSupported ? reasoningEffort : DEFAULT_REASONING_EFFORT,
      reasoningEffortSupported,
    })
  } catch (error) {
    console.error('Error in AI settings PUT:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
