import { BASE_URL } from '@/lib/constants'
import { getTopicSeoContent } from './topic-mapping'

/**
 * Generate Person schema for author pages
 * @param {Object} author - Author data
 */
export function generateAuthorSchema(author) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: author.name,
    url: `${BASE_URL}/author/${author.slug}`,
    description: author.bio_summary || `Author of ${author.totalBooks} books with ${author.totalQuotes} quotes on Wordcy`,
    ...(author.birth_year && { birthDate: author.birth_year.toString() }),
    ...(author.death_year && { deathDate: author.death_year.toString() }),
    ...(author.nationality && { nationality: author.nationality }),
    ...(author.wikipedia_url && { sameAs: [author.wikipedia_url] }),
  }
}

/**
 * Generate Book schema
 * @param {Object} book - Book data
 */
export function generateBookSchema(book) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: book.title,
    author: {
      '@type': 'Person',
      name: book.author,
    },
    url: `${BASE_URL}/book/${book.slug}`,
    ...(book.isbn && { isbn: book.isbn }),
    ...(book.isbn_13 && { isbn: book.isbn_13 }),
    ...(book.publisher && { publisher: { '@type': 'Organization', name: book.publisher } }),
    ...(book.publication_year && { datePublished: book.publication_year.toString() }),
    ...(book.thumbnail_url && { image: book.thumbnail_url }),
    ...(book.page_count && { numberOfPages: book.page_count }),
  }
}

/**
 * Generate BreadcrumbList schema
 * @param {Array} items - Array of { name, url } objects
 */
export function generateBreadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  }
}

/**
 * Generate FAQPage schema
 * @param {Array} faqs - Array of { question, answer } objects
 */
export function generateFAQSchema(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  }
}

/**
 * Generate CollectionPage schema for index pages
 * @param {Object} options - { name, description, url, itemCount, items, itemType }
 * @param {Array} options.items - Optional array of { name, url } for itemListElement (first 10 used)
 * @param {string} options.itemType - Schema.org type for items (Person, Book, etc.)
 */
export function generateCollectionSchema({ name, description, url, itemCount, items = [], itemType = 'Thing' }) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    description,
    url,
    numberOfItems: itemCount,
  }

  // Add itemListElement for rich snippet eligibility (limit to first 10)
  if (items.length > 0) {
    schema.mainEntity = {
      '@type': 'ItemList',
      numberOfItems: itemCount,
      itemListElement: items.slice(0, 10).map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': itemType,
          name: item.name,
          url: item.url,
        },
      })),
    }
  }

  return schema
}

/**
 * Generate WebPage + Quotation schema for quote detail pages
 * @param {Object} quote - Quote with books data
 * @param {string} authorSlug - Author URL slug
 * @param {string} bookSlug - Book URL slug
 */
export function generateQuotePageSchema(quote, authorSlug, bookSlug) {
  const truncatedQuote = quote.content.length > 100
    ? quote.content.substring(0, 97) + '...'
    : quote.content

  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${BASE_URL}/q/${quote.id}`,
    name: `"${truncatedQuote}" - ${quote.books.author}`,
    description: `Quote from "${quote.books.title}" by ${quote.books.author}`,
    url: `${BASE_URL}/q/${quote.id}`,
    image: `${BASE_URL}/api/og/quote?id=${quote.id}`,
    mainEntity: {
      '@type': 'Quotation',
      text: quote.content,
      author: {
        '@type': 'Person',
        name: quote.books.author,
        url: `${BASE_URL}/author/${authorSlug}`,
      },
      isPartOf: {
        '@type': 'Book',
        name: quote.books.title,
        author: {
          '@type': 'Person',
          name: quote.books.author,
        },
        url: `${BASE_URL}/book/${bookSlug}`,
      },
    },
  }
}

/**
 * Get top N items sorted by a numeric field, formatted for schema itemListElement
 * @param {Array} items - Array of items to process
 * @param {Object} options - Configuration options
 * @param {string} options.nameKey - Property name for the item name (default: 'name')
 * @param {string} options.slugKey - Property name for the URL slug (default: 'slug')
 * @param {string} options.sortKey - Property name for sorting (default: 'quoteCount')
 * @param {string} options.urlPrefix - URL prefix (e.g., '/author/' or '/book/')
 * @param {number} options.limit - Number of items to return (default: 10)
 * @returns {Array} Array of { name, url } objects
 */
export function getTopItemsForSchema(items, {
  nameKey = 'name',
  slugKey = 'slug',
  sortKey = 'quoteCount',
  urlPrefix,
  limit = 10,
}) {
  return [...items]
    .sort((a, b) => b[sortKey] - a[sortKey])
    .slice(0, limit)
    .map((item) => ({
      name: item[nameKey],
      url: `${BASE_URL}${urlPrefix}${item[slugKey]}`,
    }))
}

/**
 * Generate author FAQ content dynamically
 * @param {Object} author - Author data
 */
export function generateAuthorFAQs(author) {
  const faqs = [
    {
      question: `How many quotes are there from ${author.name}?`,
      answer: `We have ${author.totalQuotes} quotes from ${author.name} across ${author.totalBooks} book${author.totalBooks > 1 ? 's' : ''}.`,
    },
  ]

  if (author.books && author.books.length > 0) {
    const bookTitles = author.books.slice(0, 3).map((b) => `"${b.title}"`).join(', ')
    faqs.push({
      question: `What are the most popular books by ${author.name}?`,
      answer: `Popular books by ${author.name} include: ${bookTitles}${author.books.length > 3 ? ` and ${author.books.length - 3} more` : ''}.`,
    })
  }

  if (author.notable_themes && author.notable_themes.length > 0) {
    faqs.push({
      question: `What themes does ${author.name} explore in their writing?`,
      answer: `${author.name}'s work often explores themes such as ${author.notable_themes.join(', ')}.`,
    })
  }

  return faqs
}

/**
 * Generate book FAQ content dynamically
 * @param {Object} book - Book data with totalQuotes
 */
export function generateBookFAQs(book) {
  const faqs = [
    {
      question: `How many quotes are there from "${book.title}"?`,
      answer: `We have ${book.totalQuotes} quotes from "${book.title}" by ${book.author}.`,
    },
    {
      question: `Who wrote "${book.title}"?`,
      answer: `"${book.title}" was written by ${book.author}.`,
    },
  ]

  return faqs
}

/**
 * Generate CollectionPage schema for topic pages
 * Uses SEO-optimized titles from topic-mapping.js
 * @param {Object} topic - Topic data with name, slug, description, quote_count
 * @param {Array} quotes - Array of quotes for itemListElement
 * @param {Object} seoValues - Optional pre-computed SEO values to avoid redundant calls
 * @param {string} seoValues.seoTitle - Pre-computed SEO title
 * @param {string} seoValues.seoDescription - Pre-computed SEO description
 */
export function generateTopicPageSchema(topic, quotes = [], { seoTitle, seoDescription } = {}) {
  // Only compute SEO content if needed (when pre-computed values are missing)
  const seoContent = (!seoTitle || !seoDescription) ? getTopicSeoContent(topic) : null
  const title = seoTitle || seoContent?.h1Title
  const description = seoDescription || seoContent?.description

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: title,
    description: description,
    url: `${BASE_URL}/topics/${topic.slug}`,
    numberOfItems: topic.quote_count,
  }

  // Add itemListElement for rich snippet eligibility (limit to first 10)
  if (quotes.length > 0) {
    schema.mainEntity = {
      '@type': 'ItemList',
      numberOfItems: topic.quote_count,
      itemListElement: quotes.slice(0, 10).map((quote, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Quotation',
          text: quote.content.length > 150 ? quote.content.substring(0, 147) + '...' : quote.content,
          url: `${BASE_URL}/q/${quote.id}`,
          ...(quote.books && {
            author: {
              '@type': 'Person',
              name: quote.books.author,
            },
            isPartOf: {
              '@type': 'Book',
              name: quote.books.title,
            },
          }),
        },
      })),
    }
  }

  return schema
}

/**
 * Generate FAQ content for topic pages
 * Uses SEO-optimized titles for more specific FAQs
 * @param {Object} topic - Topic data
 * @param {Object} seoValues - Optional pre-computed SEO values to avoid redundant calls
 * @param {string} seoValues.seoTitle - Pre-computed SEO title
 */
export function generateTopicFAQs(topic, { seoTitle } = {}) {
  const title = seoTitle || getTopicSeoContent(topic).h1Title
  const topicLower = topic.name.toLowerCase()

  return [
    {
      question: `How many ${topicLower} quotes are on Wordcy?`,
      answer: `We have ${topic.quote_count} curated ${topicLower} quotes from various books and authors, covering themes like "${title}".`,
    },
    {
      question: `What makes a good ${topicLower} quote?`,
      answer: `The best ${topicLower} quotes capture universal truths, offer fresh perspectives, and resonate emotionally with readers.`,
    },
    {
      question: `Are these ${topicLower} quotes from real books?`,
      answer: `Yes, all quotes on Wordcy come from published books. Each quote links to its source book and author.`,
    },
  ]
}
