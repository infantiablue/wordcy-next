import { BASE_URL } from '@/lib/constants'

/**
 * Generate breadcrumb items for author page
 * @param {Object} author - Author data with name and slug
 */
export function getAuthorBreadcrumbs(author) {
  return [
    { name: 'Home', href: '/', url: BASE_URL },
    { name: 'Authors', href: '/authors', url: `${BASE_URL}/authors` },
    { name: author.name, href: `/author/${author.slug}`, url: `${BASE_URL}/author/${author.slug}` },
  ]
}

/**
 * Generate breadcrumb items for book page
 * @param {Object} book - Book data with title, author, and slug
 * @param {string} authorSlug - Author's URL slug
 */
export function getBookBreadcrumbs(book, authorSlug) {
  return [
    { name: 'Home', href: '/', url: BASE_URL },
    { name: book.author, href: `/author/${authorSlug}`, url: `${BASE_URL}/author/${authorSlug}` },
    { name: book.title, href: `/book/${book.slug}`, url: `${BASE_URL}/book/${book.slug}` },
  ]
}

/**
 * Generate breadcrumb items for authors index page
 */
export function getAuthorsIndexBreadcrumbs() {
  return [
    { name: 'Home', href: '/', url: BASE_URL },
    { name: 'Authors', href: '/authors', url: `${BASE_URL}/authors` },
  ]
}

/**
 * Generate breadcrumb items for books index page
 */
export function getBooksIndexBreadcrumbs() {
  return [
    { name: 'Home', href: '/', url: BASE_URL },
    { name: 'Books', href: '/books-browse', url: `${BASE_URL}/books-browse` },
  ]
}

/**
 * Generate breadcrumb items for quote page
 * @param {Object} quote - Quote with book data
 * @param {string} authorSlug - Author's URL slug
 * @param {string} bookSlug - Book's URL slug
 */
export function getQuoteBreadcrumbs(quote, authorSlug, bookSlug) {
  const truncatedQuote = quote.content.length > 30
    ? quote.content.substring(0, 27) + '...'
    : quote.content

  return [
    { name: 'Home', href: '/', url: BASE_URL },
    { name: quote.books.author, href: `/author/${authorSlug}`, url: `${BASE_URL}/author/${authorSlug}` },
    { name: quote.books.title, href: `/book/${bookSlug}`, url: `${BASE_URL}/book/${bookSlug}` },
    { name: `"${truncatedQuote}"`, href: `/q/${quote.id}`, url: `${BASE_URL}/q/${quote.id}` },
  ]
}

/**
 * Generate breadcrumb items for topics index page
 */
export function getTopicsIndexBreadcrumbs() {
  return [
    { name: 'Home', href: '/', url: BASE_URL },
    { name: 'Topics', href: '/topics', url: `${BASE_URL}/topics` },
  ]
}

/**
 * Generate breadcrumb items for topic detail page
 * @param {Object} topic - Topic data with name and slug
 */
export function getTopicBreadcrumbs(topic) {
  return [
    { name: 'Home', href: '/', url: BASE_URL },
    { name: 'Topics', href: '/topics', url: `${BASE_URL}/topics` },
    { name: topic.name, href: `/topics/${topic.slug}`, url: `${BASE_URL}/topics/${topic.slug}` },
  ]
}
