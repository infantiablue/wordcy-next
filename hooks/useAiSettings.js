import { useState, useCallback } from 'react'
import { DEFAULT_AI_MODEL, DEFAULT_REASONING_EFFORT } from '@/lib/constants/ai-models'
import { useToast } from '@/hooks/useToast'

/**
 * Hook for managing AI model settings in admin pages
 * Provides state, fetch, and save functionality for the configured AI model
 * @returns {Object} AI settings state and handlers
 */
export function useAiSettings() {
  const [aiModel, setAiModel] = useState(DEFAULT_AI_MODEL)
  const [reasoningEffort, setReasoningEffort] = useState(DEFAULT_REASONING_EFFORT)
  const [reasoningEffortSupported, setReasoningEffortSupported] = useState(true)
  const [savingModel, setSavingModel] = useState(false)
  const { showSuccess, showError } = useToast()

  const fetchAiSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/ai-settings')
      if (res.ok) {
        const data = await res.json()
        setAiModel(data.model || DEFAULT_AI_MODEL)
        setReasoningEffort(data.reasoningEffort || DEFAULT_REASONING_EFFORT)
        setReasoningEffortSupported(data.reasoningEffortSupported !== false)
      }
    } catch {
      // Silently fail, use default
    }
  }, [])

  const saveModel = useCallback(async () => {
    setSavingModel(true)
    try {
      const res = await fetch('/api/admin/ai-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: aiModel, reasoningEffort }),
      })
      if (res.ok) {
        const data = await res.json()
        setReasoningEffort(data.reasoningEffort || DEFAULT_REASONING_EFFORT)
        setReasoningEffortSupported(data.reasoningEffortSupported !== false)
        showSuccess(data.reasoningEffortSupported === false ? 'AI model updated; reasoning remains Medium until the database migration is applied' : 'AI settings updated')
        return true
      } else {
        const error = await res.json()
        showError(error.error || 'Failed to update AI model')
        return false
      }
    } catch {
      showError('Failed to update AI model')
      return false
    } finally {
      setSavingModel(false)
    }
  }, [aiModel, reasoningEffort, showSuccess, showError])

  return {
    aiModel,
    setAiModel,
    reasoningEffort,
    setReasoningEffort,
    reasoningEffortSupported,
    savingModel,
    fetchAiSettings,
    saveModel,
  }
}
