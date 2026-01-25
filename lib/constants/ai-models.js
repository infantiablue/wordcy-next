/**
 * AI Model Configuration
 * Defines available OpenAI models for AI-powered features (author bios, quote categorization, etc.)
 * Based on OpenAI Platform documentation: https://platform.openai.com/docs/models
 */

export const AI_MODELS = [
  {
    id: 'gpt-5-mini',
    name: 'GPT-5 Mini',
    description: 'Cost-optimized reasoning (recommended)',
    costPerMToken: 0.25,
  },
  {
    id: 'gpt-5.2',
    name: 'GPT-5.2',
    description: 'Complex reasoning, broad knowledge',
    costPerMToken: 1.25,
  },
  {
    id: 'gpt-5-nano',
    name: 'GPT-5 Nano',
    description: 'High-throughput, simple tasks',
    costPerMToken: 0.05,
  },
  {
    id: 'gpt-4o-mini',
    name: 'GPT-4o Mini (Legacy)',
    description: 'Previous generation fast model',
    costPerMToken: 0.15,
  },
]

export const DEFAULT_AI_MODEL = 'gpt-5-mini'

/**
 * Validate if a model ID is in the allowed list
 * @param {string} model - Model ID to validate
 * @returns {boolean} True if valid
 */
export function isValidModel(model) {
  return AI_MODELS.some((m) => m.id === model)
}

/**
 * Get model info by ID
 * @param {string} modelId - Model ID
 * @returns {Object|undefined} Model info or undefined
 */
export function getModelInfo(modelId) {
  return AI_MODELS.find((m) => m.id === modelId)
}
