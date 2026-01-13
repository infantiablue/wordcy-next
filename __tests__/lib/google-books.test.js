import { GoogleBooksAPI, searchBooksAutocomplete, convertToHttps } from '@/lib/google-books'

// Mock global fetch
global.fetch = jest.fn()

describe('GoogleBooksAPI', () => {
  let api

  beforeEach(() => {
    api = new GoogleBooksAPI('test-api-key')
    global.fetch.mockClear()
    jest.clearAllMocks()
  })

  describe('constructor', () => {
    it('should use provided API key', () => {
      const testApi = new GoogleBooksAPI('custom-key')
      expect(testApi.apiKey).toBe('custom-key')
    })

    it('should fallback to environment variable when no key provided', () => {
      process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY = 'env-key'
      const testApi = new GoogleBooksAPI()
      expect(testApi.apiKey).toBe('env-key')
    })
  })

  describe('searchBooks', () => {
    const mockApiResponse = {
      items: [
        {
          id: 'test-id-1',
          volumeInfo: {
            title: 'Test Book 1',
            authors: ['Test Author 1'],
            industryIdentifiers: [{ type: 'ISBN_13', identifier: '9781234567890' }],
            imageLinks: { thumbnail: 'http://example.com/thumb1.jpg' }
          }
        }
      ]
    }

    it('should search books successfully', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockApiResponse
      })

      const result = await api.searchBooks('test query', 5)

      expect(global.fetch).toHaveBeenCalledWith('/api/books/search?q=test+query&maxResults=5', {})
      expect(result).toHaveLength(1)
      expect(result[0]).toMatchObject({
        googleBooksId: 'test-id-1',
        title: 'Test Book 1',
        author: 'Test Author 1',
        isbn: '9781234567890'
      })
    })

    it('should use default maxResults of 10', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockApiResponse
      })

      await api.searchBooks('test query')

      expect(global.fetch).toHaveBeenCalledWith('/api/books/search?q=test+query&maxResults=10', {})
    })

    it('should return mock data when API fails', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
      global.fetch.mockRejectedValueOnce(new Error('API Error'))

      const result = await api.searchBooks('gatsby')

      expect(result).toHaveLength(1)
      expect(result[0].title).toBe('The Great Gatsby')
      consoleSpy.mockRestore()
    })

    it('should handle empty API response', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({})
      })

      const result = await api.searchBooks('test query')

      expect(result).toEqual([])
    })

    it('should return mock data when HTTP error occurs', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 404
      })

      const result = await api.searchBooks('gatsby')

      expect(result).toHaveLength(1)
      expect(result[0].title).toBe('The Great Gatsby')
      consoleSpy.mockRestore()
    })
  })

  describe('getBookByISBN', () => {
    const mockBookResponse = {
      items: [{
        id: 'isbn-test-id',
        volumeInfo: {
          title: 'ISBN Test Book',
          authors: ['ISBN Author'],
          industryIdentifiers: [{ type: 'ISBN_13', identifier: '9781234567890' }]
        }
      }]
    }

    it('should fetch book by ISBN successfully', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockBookResponse
      })

      const result = await api.getBookByISBN('9781234567890')

      expect(global.fetch).toHaveBeenCalledWith('/api/books/isbn/9781234567890', {})
      expect(result).toMatchObject({
        googleBooksId: 'isbn-test-id',
        title: 'ISBN Test Book',
        author: 'ISBN Author'
      })
    })

    it('should return null when no book found', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ items: [] })
      })

      const result = await api.getBookByISBN('9781234567890')

      expect(result).toBeNull()
    })

    it('should return null on API error', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
      global.fetch.mockRejectedValueOnce(new Error('API Error'))

      const result = await api.getBookByISBN('9781234567890')

      expect(result).toBeNull()
      consoleSpy.mockRestore()
    })

    it('should return null on HTTP error', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 500
      })

      const result = await api.getBookByISBN('9781234567890')

      expect(result).toBeNull()
      consoleSpy.mockRestore()
    })
  })

  describe('getBookById', () => {
    const mockBookResponse = {
      id: 'google-id-123',
      volumeInfo: {
        title: 'Book by ID',
        authors: ['ID Author'],
        industryIdentifiers: [{ type: 'ISBN_13', identifier: '9781234567890' }]
      }
    }

    it('should fetch book by Google Books ID successfully', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockBookResponse
      })

      const result = await api.getBookById('google-id-123')

      expect(global.fetch).toHaveBeenCalledWith('/api/books/google-id-123', {})
      expect(result).toMatchObject({
        googleBooksId: 'google-id-123',
        title: 'Book by ID',
        author: 'ID Author'
      })
    })

    it('should return null on API error', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
      global.fetch.mockRejectedValueOnce(new Error('API Error'))

      const result = await api.getBookById('google-id-123')

      expect(result).toBeNull()
      consoleSpy.mockRestore()
    })

    it('should return null on HTTP error', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 404
      })

      const result = await api.getBookById('google-id-123')

      expect(result).toBeNull()
      consoleSpy.mockRestore()
    })
  })

  describe('formatBookDetails', () => {
    it('should format complete book data correctly', () => {
      const mockItem = {
        id: 'test-id',
        volumeInfo: {
          title: 'Test Book',
          authors: ['Author 1', 'Author 2'],
          industryIdentifiers: [
            { type: 'ISBN_13', identifier: '9781234567890' },
            { type: 'ISBN_10', identifier: '1234567890' }
          ],
          description: 'Test description',
          pageCount: 300,
          publishedDate: '2023',
          publisher: 'Test Publisher',
          imageLinks: {
            large: 'http://example.com/large.jpg',
            thumbnail: 'http://example.com/thumb.jpg'
          },
          categories: ['Fiction', 'Mystery'],
          language: 'en',
          previewLink: 'http://example.com/preview'
        }
      }

      const result = api.formatBookDetails(mockItem)

      expect(result).toEqual({
        googleBooksId: 'test-id',
        title: 'Test Book',
        author: 'Author 1, Author 2',
        isbn: '9781234567890',
        isbn13: '9781234567890',
        publicationYear: 2023,
        description: 'Test description',
        pageCount: 300,
        publishedDate: '2023',
        publisher: 'Test Publisher',
        coverUrl: 'https://example.com/large.jpg',
        thumbnailUrl: 'https://example.com/thumb.jpg',
        categories: ['Fiction', 'Mystery'],
        language: 'en',
        previewLink: 'http://example.com/preview'
      })
    })

    it('should handle missing volumeInfo', () => {
      const mockItem = { id: 'test-id' }

      const result = api.formatBookDetails(mockItem)

      expect(result).toMatchObject({
        googleBooksId: 'test-id',
        title: 'Unknown Title',
        author: 'Unknown Author',
        isbn: null,
        coverUrl: null,
        thumbnailUrl: null,
        categories: []
      })
    })

    it('should prefer ISBN_13 over ISBN_10', () => {
      const mockItem = {
        id: 'test-id',
        volumeInfo: {
          industryIdentifiers: [
            { type: 'ISBN_10', identifier: '1234567890' },
            { type: 'ISBN_13', identifier: '9781234567890' }
          ]
        }
      }

      const result = api.formatBookDetails(mockItem)

      expect(result.isbn).toBe('9781234567890')
    })

    it('should fallback to ISBN_10 when ISBN_13 not available', () => {
      const mockItem = {
        id: 'test-id',
        volumeInfo: {
          industryIdentifiers: [
            { type: 'ISBN_10', identifier: '1234567890' }
          ]
        }
      }

      const result = api.formatBookDetails(mockItem)

      expect(result.isbn).toBe('1234567890')
    })
  })

  describe('convertToHttps', () => {
    it('should convert HTTP to HTTPS', () => {
      const result = convertToHttps('http://example.com/image.jpg')
      expect(result).toBe('https://example.com/image.jpg')
    })

    it('should leave HTTPS URLs unchanged', () => {
      const result = convertToHttps('https://example.com/image.jpg')
      expect(result).toBe('https://example.com/image.jpg')
    })

    it('should return null for null input', () => {
      const result = convertToHttps(null)
      expect(result).toBeNull()
    })

    it('should return null for undefined input', () => {
      const result = convertToHttps(undefined)
      expect(result).toBeNull()
    })
  })

  describe('getMockBooks', () => {
    it('should return all mock books when no query provided', () => {
      const result = api.getMockBooks('')
      expect(result).toHaveLength(3)
      expect(result[0].title).toBe('The Great Gatsby')
    })

    it('should filter mock books by title', () => {
      const result = api.getMockBooks('gatsby')
      expect(result).toHaveLength(1)
      expect(result[0].title).toBe('The Great Gatsby')
    })

    it('should filter mock books by author', () => {
      const result = api.getMockBooks('orwell')
      expect(result).toHaveLength(1)
      expect(result[0].title).toBe('1984')
    })

    it('should return empty array for non-matching query', () => {
      const result = api.getMockBooks('nonexistent')
      expect(result).toHaveLength(0)
    })

    it('should be case insensitive', () => {
      const result = api.getMockBooks('GATSBY')
      expect(result).toHaveLength(1)
      expect(result[0].title).toBe('The Great Gatsby')
    })
  })
})

describe('searchBooksAutocomplete', () => {
  beforeEach(() => {
    global.fetch.mockClear()
    jest.clearAllMocks()
  })

  it('should return formatted autocomplete results', async () => {
    const mockApiResponse = {
      items: [
        {
          id: 'autocomplete-id',
          volumeInfo: {
            title: 'Autocomplete Book',
            authors: ['Autocomplete Author']
          }
        }
      ]
    }

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockApiResponse
    })

    const result = await searchBooksAutocomplete('test query')

    expect(global.fetch).toHaveBeenCalledWith('/api/books/search?q=test+query&maxResults=5', {})
    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({
      value: 'autocomplete-id',
      label: 'Autocomplete Book by Autocomplete Author',
      book: expect.objectContaining({
        googleBooksId: 'autocomplete-id',
        title: 'Autocomplete Book'
      })
    })
  })

  it('should handle API errors gracefully', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    global.fetch.mockRejectedValueOnce(new Error('API Error'))

    const result = await searchBooksAutocomplete('gatsby')

    expect(result).toHaveLength(1)
    expect(result[0].book.title).toBe('The Great Gatsby')
    consoleSpy.mockRestore()
  })
})
