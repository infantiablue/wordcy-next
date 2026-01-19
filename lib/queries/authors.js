import { cache } from 'react'

/**
 * Create URL-safe slug from author name
 * Converts to lowercase ASCII, replaces non-alphanumeric with hyphens
 * @param {string} name - Author name
 * @returns {string} URL-safe slug
 */
export function slugifyAuthor(name) {
  if (!name) return ''
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/**
 * Get all unique authors with book and quote counts
 * Used for sitemap generation and authors index page
 * @param {Object} supabase - Supabase client
 */
export const getAllAuthors = cache(async (supabase) => {
  // Get all books with their authors
  const { data: books, error: booksError } = await supabase
    .from('books')
    .select('id, author')
    .not('author', 'is', null)

  if (booksError) {
    console.error('Error fetching books for authors:', booksError.message || JSON.stringify(booksError))
    return []
  }

  // Get quote counts per book using RPC for aggregation (avoids Supabase row limit)
  const { data: quoteCounts, error: quotesError } = await supabase
    .rpc('get_public_quote_counts_by_book')

  if (quotesError) {
    console.error('Error fetching quote counts:', quotesError.message || JSON.stringify(quotesError))
  }

  // Build quote count map
  const quoteCountMap = new Map()
  for (const q of quoteCounts || []) {
    quoteCountMap.set(q.book_id, Number(q.count))
  }

  // Aggregate authors with their stats
  const authorMap = new Map()
  for (const book of books || []) {
    const slug = slugifyAuthor(book.author)
    if (!authorMap.has(slug)) {
      authorMap.set(slug, {
        name: book.author,
        slug,
        bookCount: 0,
        quoteCount: 0,
        bookIds: [],
      })
    }
    const author = authorMap.get(slug)
    author.bookCount++
    author.bookIds.push(book.id)
    author.quoteCount += quoteCountMap.get(book.id) || 0
  }

  // Convert to array and sort alphabetically
  return Array.from(authorMap.values())
    .filter((a) => a.quoteCount > 0) // Only include authors with quotes
    .sort((a, b) => a.name.localeCompare(b.name))
})

/**
 * Get author details with books and quotes
 * Used for author detail page rendering
 * @param {Object} supabase - Supabase client
 * @param {string} slug - Author URL slug
 */
export const getAuthorBySlug = cache(async (supabase, slug) => {
  // First, get all books to find matching author
  const { data: allBooks, error: booksError } = await supabase
    .from('books')
    .select('id, title, author, cover_url, thumbnail_url, publication_year, publisher')
    .not('author', 'is', null)

  if (booksError) {
    console.error('Error fetching books:', booksError.message || JSON.stringify(booksError))
    return null
  }

  // Find books matching this author slug
  const authorBooks = allBooks?.filter((b) => slugifyAuthor(b.author) === slug) || []
  if (authorBooks.length === 0) return null

  const authorName = authorBooks[0].author
  const bookIds = authorBooks.map((b) => b.id)

  // Check if we have author data in authors table
  const { data: authorData } = await supabase
    .from('authors')
    .select('*')
    .eq('slug', slug)
    .single()

  // Get quotes for these books
  const { data: quotes, count } = await supabase
    .from('quotes')
    .select('id, content, book_id, like_count, save_count, created_at', { count: 'exact' })
    .in('book_id', bookIds)
    .eq('is_public', true)
    .order('like_count', { ascending: false })
    .limit(20)

  // Calculate quotes per book for sorting
  const quoteCountMap = new Map()
  for (const q of quotes || []) {
    quoteCountMap.set(q.book_id, (quoteCountMap.get(q.book_id) || 0) + 1)
  }

  // Sort books by quote count (most quotes first)
  const sortedBooks = authorBooks.sort((a, b) => {
    const countA = quoteCountMap.get(a.id) || 0
    const countB = quoteCountMap.get(b.id) || 0
    return countB - countA
  })

  // Enrich quotes with book cover URLs for consistent grid display
  const bookMap = new Map(authorBooks.map((b) => [b.id, b]))
  const enrichedQuotes = (quotes || []).map((q) => ({
    ...q,
    book_title: bookMap.get(q.book_id)?.title,
    book_thumbnail_url: bookMap.get(q.book_id)?.thumbnail_url,
    book_cover_url: bookMap.get(q.book_id)?.cover_url
  }))

  return {
    name: authorName,
    slug,
    books: sortedBooks,
    quotes: enrichedQuotes,
    totalQuotes: count || 0,
    totalBooks: authorBooks.length,
    // AI-generated content from authors table (if available)
    bio_summary: authorData?.bio_summary || null,
    writing_style: authorData?.writing_style || null,
    notable_themes: authorData?.notable_themes || null,
    reader_appeal: authorData?.reader_appeal || null,
    birth_year: authorData?.birth_year || null,
    death_year: authorData?.death_year || null,
    nationality: authorData?.nationality || null,
    wikipedia_url: authorData?.wikipedia_url || null,
    ai_reviewed: authorData?.ai_reviewed || false,
  }
})

/**
 * Get author by name (for internal lookups)
 * @param {Object} supabase - Supabase client
 * @param {string} name - Author name
 */
export const getAuthorByName = cache(async (supabase, name) => {
  const slug = slugifyAuthor(name)
  return getAuthorBySlug(supabase, slug)
})

/**
 * Get top authors by quote count
 * Used for explore page and static params generation
 * @param {Object} supabase - Supabase client
 * @param {number} limit - Number of authors to return
 */
export const getTopAuthors = cache(async (supabase, limit = 50) => {
  const authors = await getAllAuthors(supabase)
  return authors
    .sort((a, b) => b.quoteCount - a.quoteCount)
    .slice(0, limit)
})
