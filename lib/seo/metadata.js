import { BASE_URL } from '@/lib/constants'
import { getTopicSeoContent } from './topic-mapping'

export function truncateDescription(text, maxLength = 160) {
  if (text.length <= maxLength) return text
  return `${text.slice(0, maxLength - 1).replace(/\s+\S*$/, '')}…`
}

export function generateQuoteMetadata(quote) {
  const author = quote.books.author
  const book = quote.books.title
  const excerpt = quote.content
  const pageTitle = truncateDescription(`“${excerpt}” — ${author}`, 60)
  const openGraphDescription = truncateDescription(
    `Save this quote on Wordcy: “${excerpt}” by ${author}, from ${book}. Discover more memorable book quotes.`,
    120
  )

  return {
    pageTitle,
    openGraphTitle: pageTitle,
    twitterTitle: truncateDescription(`“${excerpt}” — ${author}`, 70),
    description: truncateDescription(
      `Save this memorable quote to your personal Wordcy collection: “${excerpt}” by ${author}, from ${book}. Discover more inspiring book quotes.`,
      160
    ),
    openGraphDescription,
  }
}

/**
 * Generate metadata for author pages
 * @param {Object} author - Author data with name, slug, totalQuotes, totalBooks
 */
export function generateAuthorMetadata(author) {
  const quoteLabel = author.totalQuotes === 1 ? 'Quote' : 'Quotes'
  const bookLabel = author.totalBooks === 1 ? 'book' : 'books'
  const title = `${author.name} Quotes - ${author.totalQuotes} Inspiring ${quoteLabel}`
  const description = truncateDescription(
    `Explore ${author.totalQuotes} memorable ${quoteLabel.toLowerCase()} from ${author.name}, collected from ${author.totalBooks} ${bookLabel}. Save favorites and discover more literary wisdom.`
  )

  return {
    title,
    description,
    alternates: {
      canonical: `${BASE_URL}/author/${author.slug}`,
    },
    openGraph: {
      type: 'profile',
      title,
      description,
      url: `${BASE_URL}/author/${author.slug}`,
      images: [
        {
          url: `${BASE_URL}/og-image.png`,
          width: 1200,
          height: 630,
          alt: `${author.name} quotes on Wordcy`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  }
}

/**
 * Generate metadata for book pages
 * @param {Object} book - Book data with title, author, slug, totalQuotes
 */
export function generateBookMetadata(book) {
  const quoteLabel = book.totalQuotes === 1 ? 'Quote' : 'Quotes'
  const title = `${book.title} by ${book.author} - ${book.totalQuotes} ${quoteLabel}`
  const description = truncateDescription(
    `Explore ${book.totalQuotes} ${quoteLabel.toLowerCase()} from ${book.title} by ${book.author}. Find wisdom, save your favorites, and share inspiring passages.`
  )

  return {
    title,
    description,
    alternates: {
      canonical: `${BASE_URL}/book/${book.slug}`,
    },
    openGraph: {
      type: 'book',
      title,
      description,
      url: `${BASE_URL}/book/${book.slug}`,
      ...(book.thumbnail_url && {
        images: [{ url: book.thumbnail_url, alt: book.title }],
      }),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  }
}

/**
 * Generate metadata for authors index page
 * @param {number} totalAuthors - Total number of authors
 */
export function generateAuthorsIndexMetadata(totalAuthors) {
  const title = `Browse Authors - ${totalAuthors} Writers & Their Quotes`
  const description = `Explore quotes from ${totalAuthors} authors. Find your favorite writers and discover memorable passages from their books.`

  return {
    title,
    description,
    alternates: {
      canonical: `${BASE_URL}/authors`,
    },
    openGraph: {
      type: 'website',
      title,
      description,
      url: `${BASE_URL}/authors`,
      images: [
        {
          url: `${BASE_URL}/og-image.png`,
          width: 1200,
          height: 630,
          alt: 'Browse Authors on Wordcy',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  }
}

/**
 * Generate metadata for books index page
 * @param {number} totalBooks - Total number of books
 */
export function generateBooksIndexMetadata(totalBooks) {
  const title = `Browse Books - ${totalBooks} Books & Their Quotes`
  const description = `Explore quotes from ${totalBooks} books. Find memorable passages and wisdom from literature's finest works.`

  return {
    title,
    description,
    alternates: {
      canonical: `${BASE_URL}/books-browse`,
    },
    openGraph: {
      type: 'website',
      title,
      description,
      url: `${BASE_URL}/books-browse`,
      images: [
        {
          url: `${BASE_URL}/og-image.png`,
          width: 1200,
          height: 630,
          alt: 'Browse Books on Wordcy',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  }
}

/**
 * Minimum quote threshold for indexing topic pages
 * Pages below this threshold get noindex to prevent thin content penalties
 */
export const MIN_QUOTES_FOR_INDEX = 5

/**
 * Generate metadata for topic detail page
 * Uses SEO-optimized titles from topic-mapping.js with database override support
 * Adds noindex for thin content pages (< MIN_QUOTES_FOR_INDEX quotes)
 * @param {Object} topic - Topic data with name, slug, quote_count, description
 */
export function generateTopicMetadata(topic) {
  const { metaTitle: title, description } = getTopicSeoContent(topic)
  const quoteCount = topic.quote_count || 0

  // Prevent thin content pages from being indexed
  const isThinContent = quoteCount < MIN_QUOTES_FOR_INDEX

  return {
    title,
    description,
    alternates: {
      canonical: `${BASE_URL}/topics/${topic.slug}`,
    },
    // Add noindex for thin content pages
    ...(isThinContent && {
      robots: {
        index: false,
        follow: true, // Still allow link equity to flow
      },
    }),
    openGraph: {
      type: 'website',
      title,
      description,
      url: `${BASE_URL}/topics/${topic.slug}`,
      images: [
        {
          url: `${BASE_URL}/og-image.png`,
          width: 1200,
          height: 630,
          alt: `${topic.name} quotes on Wordcy`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  }
}

/**
 * Generate metadata for topics index page
 * @param {number} totalTopics - Total number of topics
 */
export function generateTopicsIndexMetadata(totalTopics) {
  const title = `Browse Quote Topics - ${totalTopics} Categories of Wisdom`
  const description = `Explore quotes organized by ${totalTopics} topics including love, wisdom, success, and more. Find inspiring words for every moment.`

  return {
    title,
    description,
    alternates: {
      canonical: `${BASE_URL}/topics`,
    },
    openGraph: {
      type: 'website',
      title,
      description,
      url: `${BASE_URL}/topics`,
      images: [
        {
          url: `${BASE_URL}/og-image.png`,
          width: 1200,
          height: 630,
          alt: 'Browse Quote Topics on Wordcy',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  }
}
