import { DEFAULT_AI_MODEL } from "@/lib/constants/ai-models";
import OpenAI from "openai";

// Initialize OpenAI client (lazy initialization)
let openaiClient = null;

/**
 * Get OpenAI client instance
 * @returns {OpenAI} OpenAI client
 */
export function getOpenAIClient() {
	if (!openaiClient) {
		const apiKey = process.env.OPENAI_API_KEY;
		if (!apiKey) {
			throw new Error("OPENAI_API_KEY environment variable is not set");
		}
		openaiClient = new OpenAI({ apiKey });
	}
	return openaiClient;
}

/**
 * Generate completion using configured AI model
 * @param {string} prompt - The prompt to send
 * @param {Object} options - Additional options
 * @param {string} options.model - OpenAI model to use (defaults to DEFAULT_AI_MODEL)
 * @param {number} options.maxTokens - Max tokens in response
 * @param {number} options.temperature - Temperature for generation
 * @returns {Promise<string>} Generated text
 */
export async function generateCompletion(prompt, options = {}) {
	const client = getOpenAIClient();

	const { model = DEFAULT_AI_MODEL, maxTokens = 500, temperature = 0.7, reasoningEffort = 'medium' } = options;

	// GPT-5 and o-series models have different parameter requirements
	const isReasoningModel = model.startsWith("gpt-5") || model.startsWith("o1") || model.startsWith("o3");

	// Build request options based on model type
	const requestOptions = {
		model,
		messages: [
			{
				role: "system",
				content:
					"You are a knowledgeable literary assistant. Provide accurate, factual information about authors and their works. Always respond with valid JSON when requested.",
			},
			{
				role: "user",
				content: prompt,
			},
		],
		// max_completion_tokens replaces deprecated max_tokens (required for o-series and GPT-5 models)
		max_completion_tokens: maxTokens,
		response_format: { type: "json_object" },
	};

	if (isReasoningModel) {
		// GPT-5 and o-series models: use reasoning_effort instead of temperature
		// Options: 'low', 'medium', 'high' - higher uses more reasoning tokens for better quality
		requestOptions.reasoning_effort = reasoningEffort;
	} else {
		// Legacy models: support temperature parameter
		requestOptions.temperature = temperature;
	}

	const response = await client.chat.completions.create(requestOptions);

	const content = response.choices[0]?.message?.content || "";

	// Log warning if response is empty or truncated
	if (!content) {
		console.warn("OpenAI returned empty response. Finish reason:", response.choices[0]?.finish_reason);
	} else if (response.choices[0]?.finish_reason === "length") {
		console.warn("OpenAI response may be truncated (finish_reason: length). Consider increasing max_completion_tokens.");
	}

	return content;
}

/**
 * Parse JSON response safely
 * @param {string} text - JSON string to parse
 * @returns {Object|null} Parsed object or null
 */
export function parseJSONResponse(text) {
	if (!text || text.trim() === "") {
		console.error("Cannot parse empty response");
		return null;
	}

	try {
		return JSON.parse(text);
	} catch (error) {
		console.error("Failed to parse JSON response:", error.message);
		console.error("Raw response:", text.substring(0, 200));
		return null;
	}
}
