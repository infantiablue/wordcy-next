import { BASE_URL } from '@/lib/constants'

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
 * @param {Object} options - { name, description, url, itemCount }
 */
export function generateCollectionSchema({ name, description, url, itemCount }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    description,
    url,
    numberOfItems: itemCount,
  }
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
      answer: `"${book.title}" was written by ${book.author}${book.publication_year ? ` and published in ${book.publication_year}` : ''}.`,
    },
  ]

  return faqs
}
