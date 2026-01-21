import { BASE_URL } from '@/lib/constants'

/**
 * Generate metadata for author pages
 * @param {Object} author - Author data with name, slug, totalQuotes, totalBooks
 */
export function generateAuthorMetadata(author) {
  const title = `${author.name} Quotes - ${author.totalQuotes} Inspiring Quotes`
  const description = author.bio_summary
    ? `${author.bio_summary} Discover ${author.totalQuotes} memorable quotes from ${author.totalBooks} books.`
    : `Discover ${author.totalQuotes} memorable quotes from ${author.name}'s ${author.totalBooks} books. Save your favorites and share the wisdom.`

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
  const title = `"${book.title}" by ${book.author} - ${book.totalQuotes} Quotes`
  const description = `Explore ${book.totalQuotes} quotes from "${book.title}" by ${book.author}. Find wisdom, save your favorites, and share inspiring passages.`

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
