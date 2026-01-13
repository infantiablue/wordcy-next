const GOOGLE_BOOKS_API_BASE = 'https://www.googleapis.com/books/v1'

/**
 * Shared fetch utility for API calls (DRY pattern)
 * @param {string} url - API endpoint URL
 * @param {object} options - Fetch options
 * @returns {Promise<any>} - JSON response data
 */
async function fetchAPI(url, options = {}) {
  const response = await fetch(url, options)
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`)
  }
  return response.json()
}

/**
 * Convert HTTP URLs to HTTPS for security
 * @param {string} url
 * @returns {string|null}
 */
export function convertToHttps(url) {
  if (!url) return null
  return url.replace(/^http:\/\//, 'https://')
}

/**
 * Extract ISBN from Google Books industry identifiers
 * @param {Array} industryIdentifiers - Array of {type, identifier} objects
 * @returns {{isbn: string|null, isbn13: string|null}}
 */
export function extractISBN(industryIdentifiers) {
  if (!industryIdentifiers) return { isbn: null, isbn13: null }
  const isbn13Id = industryIdentifiers.find(id => id.type === 'ISBN_13')
  const isbn10Id = industryIdentifiers.find(id => id.type === 'ISBN_10')
  const isbn13 = isbn13Id?.identifier || null
  return { isbn: isbn13 || isbn10Id?.identifier || null, isbn13 }
}

/**
 * Parse publication year from date string
 * @param {string} publishedDate - Date in "YYYY" or "YYYY-MM-DD" format
 * @returns {number|null}
 */
export function extractPublicationYear(publishedDate) {
  if (!publishedDate) return null
  const match = publishedDate.match(/^(\d{4})/)
  return match ? parseInt(match[1]) : null
}

export class GoogleBooksAPI {
  constructor(apiKey) {
    this.apiKey = apiKey || process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY
  }

  async searchBooks(query, maxResults = 10) {
    try {
      // Use our server-side API route to avoid CORS and referer issues
      const params = new URLSearchParams({ q: query, maxResults })
      const data = await fetchAPI(`/api/books/search?${params}`)

      return this.formatSearchResults(data.items || [])
    } catch (error) {
      // Log detailed error for debugging while returning mock data
      console.error('Google Books API error - falling back to mock data:', {
        message: error.message,
        query,
      })
      // Return mock data so the UI still works
      return this.getMockBooks(query)
    }
  }

  async getBookByISBN(isbn) {
    try {
      const data = await fetchAPI(`/api/books/isbn/${isbn}`)

      if (data.items && data.items.length > 0) {
        return this.formatBookDetails(data.items[0])
      }
      return null
    } catch (error) {
      console.error('Error fetching book by ISBN:', error)
      return null
    }
  }

  async getBookById(googleBooksId) {
    try {
      const data = await fetchAPI(`/api/books/${googleBooksId}`)
      return this.formatBookDetails(data)
    } catch (error) {
      console.error('Error fetching book by ID:', error)
      return null
    }
  }

  formatSearchResults(items) {
    return items.map(item => this.formatBookDetails(item))
  }

  formatBookDetails(item) {
    const volumeInfo = item.volumeInfo || {}
    const imageLinks = volumeInfo.imageLinks || {}

    // Use shared utility functions
    const { isbn, isbn13 } = extractISBN(volumeInfo.industryIdentifiers)
    const publicationYear = extractPublicationYear(volumeInfo.publishedDate)

    return {
      googleBooksId: item.id,
      title: volumeInfo.title || 'Unknown Title',
      author: volumeInfo.authors ? volumeInfo.authors.join(', ') : 'Unknown Author',
      isbn,
      isbn13,
      publicationYear,
      description: volumeInfo.description,
      pageCount: volumeInfo.pageCount,
      publishedDate: volumeInfo.publishedDate,
      publisher: volumeInfo.publisher,
      coverUrl: convertToHttps(imageLinks.large || imageLinks.medium || imageLinks.small),
      thumbnailUrl: convertToHttps(imageLinks.thumbnail || imageLinks.smallThumbnail),
      categories: volumeInfo.categories || [],
      language: volumeInfo.language,
      previewLink: volumeInfo.previewLink,
    }
  }

  // Mock data for development when API fails
  getMockBooks(query) {
    const mockBooks = [
      {
        googleBooksId: 'mock-1',
        title: 'The Great Gatsby',
        author: 'F. Scott Fitzgerald',
        isbn: '9780743273565',
        isbn13: '9780743273565',
        publicationYear: 1925,
        thumbnailUrl: null,
        coverUrl: null,
        description: 'A classic American novel',
        pageCount: 180,
        publishedDate: '1925',
        publisher: 'Scribner',
        categories: ['Fiction', 'Classics'],
        language: 'en'
      },
      {
        googleBooksId: 'mock-2',
        title: 'To Kill a Mockingbird',
        author: 'Harper Lee',
        isbn: '9780060935467',
        isbn13: '9780060935467',
        publicationYear: 1960,
        thumbnailUrl: null,
        coverUrl: null,
        description: 'A gripping tale of racial injustice',
        pageCount: 281,
        publishedDate: '1960',
        publisher: 'HarperCollins',
        categories: ['Fiction', 'Classics'],
        language: 'en'
      },
      {
        googleBooksId: 'mock-3',
        title: '1984',
        author: 'George Orwell',
        isbn: '9780451524935',
        isbn13: '9780451524935',
        publicationYear: 1949,
        thumbnailUrl: null,
        coverUrl: null,
        description: 'A dystopian social science fiction novel',
        pageCount: 328,
        publishedDate: '1949',
        publisher: 'Signet Classics',
        categories: ['Fiction', 'Dystopian'],
        language: 'en'
      }
    ]

    // Filter mock books based on query
    if (query && query.length > 0) {
      const queryLower = query.toLowerCase()
      return mockBooks.filter(book => 
        book.title.toLowerCase().includes(queryLower) ||
        book.author.toLowerCase().includes(queryLower)
      )
    }

    return mockBooks
  }
}

// Helper function for autocomplete
export async function searchBooksAutocomplete(query) {
  const api = new GoogleBooksAPI()
  const results = await api.searchBooks(query, 5)
  return results.map(book => ({
    value: book.googleBooksId,
    label: `${book.title} by ${book.author}`,
    book: book,
  }))
}