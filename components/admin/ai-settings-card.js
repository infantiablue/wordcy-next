'use client'

import { AI_MODELS, REASONING_EFFORTS } from '@/lib/constants/ai-models'

/**
 * Shared AI Settings card for admin pages
 * @param {Object} props
 * @param {string} props.aiModel - Current AI model ID
 * @param {Function} props.setAiModel - Function to update model selection
 * @param {boolean} props.savingModel - Whether the model is currently being saved
 * @param {Function} props.saveModel - Function to save the model
 * @param {string} props.helperText - Context-specific helper text
 */
export function AiSettingsCard({ aiModel, setAiModel, reasoningEffort, setReasoningEffort, reasoningEffortSupported, savingModel, saveModel, helperText }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm mb-8">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
        AI Settings
      </h2>
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="flex items-center gap-2">
          <label htmlFor="aiModel" className="text-sm text-gray-700 dark:text-gray-300">
            Model:
          </label>
          <select
            id="aiModel"
            value={aiModel}
            onChange={(e) => setAiModel(e.target.value)}
            className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm min-w-70"
            disabled={savingModel || !reasoningEffortSupported}
          >
            {AI_MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} - {m.description}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="reasoningEffort" className="text-sm text-gray-700 dark:text-gray-300">
            Reasoning:
          </label>
          <select
            id="reasoningEffort"
            value={reasoningEffort}
            onChange={(e) => setReasoningEffort(e.target.value)}
            className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
            disabled={savingModel}
          >
            {REASONING_EFFORTS.map((effort) => (
              <option key={effort} value={effort}>
                {effort === 'xhigh' ? 'Extra high' : effort[0].toUpperCase() + effort.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={saveModel}
          disabled={savingModel}
          className="px-4 py-1.5 bg-amber-700 text-white rounded-lg hover:bg-amber-800 disabled:opacity-50 disabled:cursor-not-allowed text-sm flex items-center gap-2"
        >
          {savingModel && (
            <div className="animate-spin rounded-full h-3 w-3 border-2 border-white border-t-transparent" />
          )}
          {savingModel ? 'Saving...' : 'Save'}
        </button>
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">
        {helperText}
      </p>
      {!reasoningEffortSupported && (
        <p className="text-xs text-amber-700 dark:text-amber-300 mt-2">
          Reasoning is set to Medium until the database migration is applied.
        </p>
      )}
    </div>
  )
}
