import { DEFAULT_AI_MODEL } from "@/lib/constants/ai-models";
import { VALID_EMOTIONS, VALID_TOPICS, validateEmotions, validateTopics } from "@/lib/constants/topics";
import { generateCompletion, parseJSONResponse } from "@/lib/openai";

/**
 * Categorize a quote using AI
 * @param {string} content - Quote text
 * @param {string} bookTitle - Book title
 * @param {string} author - Author name
 * @param {Object} options - Options including model and reasoningEffort
 * @param {string} options.model - OpenAI model to use (defaults to DEFAULT_AI_MODEL)
 * @returns {Promise<Object|null>} { topics, primary_topic, emotions } or null on error
 */
export async function categorizeQuote(content, bookTitle, author, options = {}) {
	const { model = DEFAULT_AI_MODEL, reasoningEffort = 'medium' } = options;
	const prompt = `Analyze this quote and categorize it.

Quote: "${content}"
From: "${bookTitle}" by ${author}

Return a JSON object with:
{
  "primary_topic": "the single most relevant topic",
  "topics": ["primary_topic", "other_relevant_topic"],
  "emotions": ["emotional_tone"]
}

VALID TOPICS (choose only from this list):
${VALID_TOPICS.join(", ")}

VALID EMOTIONS (choose only from this list):
${VALID_EMOTIONS.join(", ")}

RULES:
- primary_topic: The single most fitting topic from the valid list
- topics: Array with primary_topic first, plus 0-2 additional related topics (max 3 total)
- emotions: 1-2 emotions that describe the quote's tone
- Only use values from the valid lists above
- Return valid JSON only, no explanation`;

	try {
		const response = await generateCompletion(prompt, {
			model,
			// GPT-5 models use reasoning tokens that count against the limit
			// Even with medium reasoning effort, we need 1000+ tokens for reliable output
			maxTokens: 1500,
			temperature: 0.2, // Low for consistency (ignored for GPT-5/o-series models)
			reasoningEffort,
		});

		const parsed = parseJSONResponse(response);
		if (!parsed) {
			console.error("Failed to parse quote categorization response");
			return null;
		}

		// Validate and sanitize response
		const primary_topic = VALID_TOPICS.includes(parsed.primary_topic) ? parsed.primary_topic : null;

		let topics = validateTopics(parsed.topics);
		const emotions = validateEmotions(parsed.emotions);

		// Ensure primary_topic is in topics array and first
		if (primary_topic && !topics.includes(primary_topic)) {
			topics = [primary_topic, ...topics];
		} else if (primary_topic && topics[0] !== primary_topic) {
			topics = [primary_topic, ...topics.filter((t) => t !== primary_topic)];
		}

		// Limit to max 3 topics
		topics = topics.slice(0, 3);

		// If we couldn't determine any topic, return null
		if (!primary_topic && topics.length === 0) {
			console.error("Could not determine topic for quote");
			return null;
		}

		return {
			topics,
			primary_topic: primary_topic || topics[0],
			emotions: emotions.slice(0, 2), // Max 2 emotions
		};
	} catch (error) {
		console.error("Error categorizing quote:", error);
		return null;
	}
}

/**
 * Batch categorize quotes
 * @param {Array<Object>} quotes - Array of { id, content, book_title, author }
 * @param {Object} options - Options including model and onProgress callback
 * @param {string} options.model - OpenAI model to use
 * @param {Function} options.onProgress - Callback for progress updates
 * @returns {Promise<Array<Object>>} Results with id, topics, primary_topic, emotions, success
 */
export async function batchCategorizeQuotes(quotes, options = {}) {
	const { model = DEFAULT_AI_MODEL, reasoningEffort = 'medium', onProgress = () => {} } = options;
	const results = [];

	for (let i = 0; i < quotes.length; i++) {
		const quote = quotes[i];

		onProgress({
			current: i + 1,
			total: quotes.length,
			quoteId: quote.id,
			content: quote.content?.substring(0, 50) + "...",
		});

		const categorization = await categorizeQuote(
			quote.content,
			quote.book_title || quote.books?.title || "Unknown",
			quote.author || quote.books?.author || "Unknown",
			{ model, reasoningEffort },
		);

		results.push({
			id: quote.id,
			...categorization,
			success: categorization !== null,
		});

		// Small delay to avoid rate limiting (200ms between calls)
		if (i < quotes.length - 1) {
			await new Promise((resolve) => setTimeout(resolve, 200));
		}
	}

	return results;
}
