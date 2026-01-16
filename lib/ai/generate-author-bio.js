import { generateCompletion, parseJSONResponse } from '@/lib/openai'

/**
 * Generate author bio content using OpenAI GPT-4o-mini
 * @param {string} authorName - Author's name
 * @param {Array<string>} bookTitles - List of book titles by this author
 * @returns {Promise<Object|null>} Generated content or null on error
 */
export async function generateAuthorBio(authorName, bookTitles = []) {
  const booksContext = bookTitles.length > 0
    ? `who wrote these books: ${bookTitles.join(', ')}`
    : ''

  const prompt = `Generate content for author "${authorName}" ${booksContext}.

Return a JSON object with exactly these fields:
{
  "bio_summary": "2-3 sentence biography focusing on their literary career and significance. Be factual and concise.",
  "writing_style": "1-2 sentences describing their distinctive writing style, tone, and narrative approach.",
  "notable_themes": ["theme1", "theme2", "theme3", "theme4", "theme5"],
  "reader_appeal": "1-2 sentences on why readers are drawn to their work and what makes it memorable."
}

Guidelines:
- Be factual and accurate. If you're unsure about specific details, focus on their writing rather than personal life.
- For notable_themes, provide 3-5 themes that commonly appear in their work.
- Keep the tone professional but engaging.
- Do not include birth/death years in bio_summary (we store those separately).
- If the author is not well-known, focus on the themes and style evident in their book titles.`

  try {
    const response = await generateCompletion(prompt, {
      maxTokens: 500,
      temperature: 0.7,
    })

    const parsed = parseJSONResponse(response)
    if (!parsed) {
      console.error('Failed to parse author bio response')
      return null
    }

    // Validate required fields
    const requiredFields = ['bio_summary', 'writing_style', 'notable_themes', 'reader_appeal']
    for (const field of requiredFields) {
      if (!parsed[field]) {
        console.error(`Missing required field: ${field}`)
        return null
      }
    }

    // Ensure notable_themes is an array
    if (!Array.isArray(parsed.notable_themes)) {
      parsed.notable_themes = [parsed.notable_themes]
    }

    return {
      bio_summary: parsed.bio_summary,
      writing_style: parsed.writing_style,
      notable_themes: parsed.notable_themes,
      reader_appeal: parsed.reader_appeal,
    }
  } catch (error) {
    console.error('Error generating author bio:', error)
    return null
  }
}

/**
 * Batch generate author bios
 * @param {Array<Object>} authors - Array of { name, books: [{ title }] }
 * @param {Function} onProgress - Callback for progress updates
 * @returns {Promise<Array<Object>>} Results with name, slug, and generated content
 */
export async function batchGenerateAuthorBios(authors, onProgress = () => {}) {
  const results = []

  for (let i = 0; i < authors.length; i++) {
    const author = authors[i]
    const bookTitles = author.books?.map((b) => b.title) || []

    onProgress({
      current: i + 1,
      total: authors.length,
      authorName: author.name,
    })

    const bio = await generateAuthorBio(author.name, bookTitles)

    results.push({
      name: author.name,
      slug: author.slug,
      ...bio,
      success: bio !== null,
    })

    // Small delay to avoid rate limiting
    if (i < authors.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 200))
    }
  }

  return results
}
