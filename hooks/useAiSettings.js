import { useState, useCallback } from 'react'
import { DEFAULT_AI_MODEL } from '@/lib/constants/ai-models'
import { useToast } from '@/hooks/useToast'

/**
 * Hook for managing AI model settings in admin pages
 * Provides state, fetch, and save functionality for the configured AI model
 * @returns {Object} AI settings state and handlers
 */
export function useAiSettings() {
  const [aiModel, setAiModel] = useState(DEFAULT_AI_MODEL)
  const [savingModel, setSavingModel] = useState(false)
  const { showSuccess, showError } = useToast()

  const fetchAiSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/ai-settings')
      if (res.ok) {
        const data = await res.json()
        setAiModel(data.model || DEFAULT_AI_MODEL)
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
        body: JSON.stringify({ model: aiModel }),
      })
      if (res.ok) {
        showSuccess('AI model updated')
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
  }, [aiModel, showSuccess, showError])

  return {
    aiModel,
    setAiModel,
    savingModel,
    fetchAiSettings,
    saveModel,
  }
}
