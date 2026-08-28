/**
 * AI Model Configuration
 * Defines available OpenAI models for AI-powered features (author bios, quote categorization, etc.)
 * Based on OpenAI Platform documentation: https://platform.openai.com/docs/models
 */

export const AI_MODELS = [
  {
    id: 'gpt-5.6-sol',
    name: 'GPT-5.6 Sol',
    description: 'Latest flagship model for complex professional work',
  },
  {
    id: 'gpt-5.6-terra',
    name: 'GPT-5.6 Terra',
    description: 'Latest balanced model for quality and cost',
  },
  {
    id: 'gpt-5.6-luna',
    name: 'GPT-5.6 Luna',
    description: 'Latest efficient model for high-volume workloads',
  },
]

export const DEFAULT_AI_MODEL = 'gpt-5.6-sol'
export const REASONING_EFFORTS = ['low', 'medium', 'high', 'xhigh']
export const DEFAULT_REASONING_EFFORT = 'medium'

/**
 * Validate if a model ID is in the allowed list
 * @param {string} model - Model ID to validate
 * @returns {boolean} True if valid
 */
export function isValidModel(model) {
  return AI_MODELS.some((m) => m.id === model)
}

export function isValidReasoningEffort(reasoningEffort) {
  return REASONING_EFFORTS.includes(reasoningEffort)
}

/**
 * Get model info by ID
 * @param {string} modelId - Model ID
 * @returns {Object|undefined} Model info or undefined
 */
export function getModelInfo(modelId) {
  return AI_MODELS.find((m) => m.id === modelId)
}
