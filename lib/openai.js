import OpenAI from 'openai'

// Initialize OpenAI client (lazy initialization)
let openaiClient = null

/**
 * Get OpenAI client instance
 * @returns {OpenAI} OpenAI client
 */
export function getOpenAIClient() {
  if (!openaiClient) {
    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY environment variable is not set')
    }
    openaiClient = new OpenAI({ apiKey })
  }
  return openaiClient
}

/**
 * Generate completion using GPT-4o-mini
 * @param {string} prompt - The prompt to send
 * @param {Object} options - Additional options
 * @returns {Promise<string>} Generated text
 */
export async function generateCompletion(prompt, options = {}) {
  const client = getOpenAIClient()

  const {
    model = 'gpt-4o-mini',
    maxTokens = 500,
    temperature = 0.7,
  } = options

  const response = await client.chat.completions.create({
    model,
    messages: [
      {
        role: 'system',
        content: 'You are a knowledgeable literary assistant. Provide accurate, factual information about authors and their works. Always respond with valid JSON when requested.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
    max_tokens: maxTokens,
    temperature,
    response_format: { type: 'json_object' },
  })

  return response.choices[0]?.message?.content || ''
}

/**
 * Parse JSON response safely
 * @param {string} text - JSON string to parse
 * @returns {Object|null} Parsed object or null
 */
export function parseJSONResponse(text) {
  try {
    return JSON.parse(text)
  } catch (error) {
    console.error('Failed to parse JSON response:', error)
    return null
  }
}
