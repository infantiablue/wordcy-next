import { cache } from 'react'
import { slugifyAuthor } from './authors'

/**
 * Create URL-safe slug from book title and author
 * Format: "the-great-gatsby-fitzgerald"
 * @param {string} title - Book title
 * @param {string} author - Author name
 * @returns {string} URL-safe slug
 */
export function slugifyBook(title, author) {
  if (!title) return ''

  const titleSlug = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

  // Get author's last name for disambiguation
  const authorLastName = author
    ? author
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .split(' ')
        .pop()
        .replace(/[^a-z0-9]+/g, '')
    : ''

  return authorLastName ? `${titleSlug}-${authorLastName}` : titleSlug
}

/**
 * Get all books with quote counts
 * Used for sitemap generation and books index page
 * @param {Object} supabase - Supabase client
 */
export const getAllBooks = cache(async (supabase) => {
  // Get all books
  const { data: books, error: booksError } = await supabase
    .from('books')
    .select('id, title, author, cover_url, thumbnail_url, publication_year')
    .order('title', { ascending: true })

  if (booksError) {
    console.error('Error fetching books:', booksError.message || JSON.stringify(booksError))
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

  // Add slug and quote count to each book
  return (books || [])
    .map((book) => ({
      ...book,
      slug: slugifyBook(book.title, book.author),
      quoteCount: quoteCountMap.get(book.id) || 0,
      authorSlug: slugifyAuthor(book.author),
    }))
    .filter((b) => b.quoteCount > 0) // Only include books with quotes
})

/**
 * Get book details with quotes
 * Used for book detail page rendering
 * @param {Object} supabase - Supabase client
 * @param {string} slug - Book URL slug
 */
export const getBookBySlug = cache(async (supabase, slug) => {
  // Get all books to find matching slug
  const { data: allBooks, error: booksError } = await supabase
    .from('books')
    .select('*')

  if (booksError) {
    console.error('Error fetching books:', booksError.message || JSON.stringify(booksError))
    return null
  }

  // Find book matching this slug
  const book = allBooks?.find((b) => slugifyBook(b.title, b.author) === slug)
  if (!book) return null

  // Get quotes for this book
  const { data: quotes, count } = await supabase
    .from('quotes')
    .select('id, content, page_number, like_count, save_count, source, created_at', { count: 'exact' })
    .eq('book_id', book.id)
    .eq('is_public', true)
    .order('like_count', { ascending: false })
    .limit(50)

  return {
    ...book,
    slug,
    authorSlug: slugifyAuthor(book.author),
    quotes: quotes || [],
    totalQuotes: count || 0,
  }
})

/**
 * Get book by ID
 * @param {Object} supabase - Supabase client
 * @param {string} id - Book UUID
 */
export const getBookById = cache(async (supabase, id) => {
  const { data: book, error } = await supabase
    .from('books')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !book) return null

  return {
    ...book,
    slug: slugifyBook(book.title, book.author),
    authorSlug: slugifyAuthor(book.author),
  }
})

/**
 * Get top books by quote count
 * Used for explore page and static params generation
 * @param {Object} supabase - Supabase client
 * @param {number} limit - Number of books to return
 */
export const getTopBooks = cache(async (supabase, limit = 50) => {
  const books = await getAllBooks(supabase)
  return books
    .sort((a, b) => b.quoteCount - a.quoteCount)
    .slice(0, limit)
})

/**
 * Get books by author slug
 * @param {Object} supabase - Supabase client
 * @param {string} authorSlug - Author URL slug
 */
export const getBooksByAuthorSlug = cache(async (supabase, authorSlug) => {
  const allBooks = await getAllBooks(supabase)
  return allBooks.filter((b) => b.authorSlug === authorSlug)
})
