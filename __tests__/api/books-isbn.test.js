/**
 * @jest-environment node
 */

// Mock fetch globally
global.fetch = jest.fn()

describe('/api/books/isbn/[isbn]', () => {
  let GET

  beforeAll(async () => {
    const module = await import('@/app/api/books/isbn/[isbn]/route')
    GET = module.GET
  })

  beforeEach(() => {
    fetch.mockClear()
    jest.clearAllMocks()
  })

  afterEach(() => {
    jest.resetAllMocks()
  })

  describe('GET /api/books/isbn/[isbn]', () => {
    it('should fetch book by ISBN successfully', async () => {
      const mockBook = {
        kind: 'books#volume',
        id: 'test-id',
        volumeInfo: {
          title: 'Test Book',
          authors: ['Test Author'],
          publishedDate: '2023',
          description: 'A test book',
          industryIdentifiers: [
            {
              type: 'ISBN_13',
              identifier: '9781234567890'
            }
          ],
          pageCount: 200,
          categories: ['Fiction'],
          imageLinks: {
            thumbnail: 'http://example.com/thumbnail.jpg'
          },
          language: 'en'
        }
      }

      const mockResponse = {
        kind: 'books#volumes',
        totalItems: 1,
        items: [mockBook]
      }

      fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      })

      const request = new Request('http://localhost:3000/api/books/isbn/9781234567890')
      const response = await GET(request, { params: Promise.resolve({ isbn: '9781234567890' }) })
      const data = await response.json()

      expect(data).toEqual(mockResponse)
      expect(fetch).toHaveBeenCalledWith(
        'https://www.googleapis.com/books/v1/volumes?q=isbn:9781234567890&key=test-google-books-key'
      )
    })

    it('should handle fetch error and return 500', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
      fetch.mockRejectedValueOnce(new Error('Network error'))

      const request = new Request('http://localhost:3000/api/books/isbn/9781234567890')
      const response = await GET(request, { params: Promise.resolve({ isbn: '9781234567890' }) })
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Failed to fetch book')
      consoleSpy.mockRestore()
    })

    it('should work without API key', async () => {
      // Temporarily remove API key
      const originalApiKey = process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY
      delete process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY

      const mockResponse = {
        kind: 'books#volumes',
        totalItems: 0,
        items: []
      }

      fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      })

      const request = new Request('http://localhost:3000/api/books/isbn/9781234567890')
      await GET(request, { params: Promise.resolve({ isbn: '9781234567890' }) })

      expect(fetch).toHaveBeenCalledWith(
        'https://www.googleapis.com/books/v1/volumes?q=isbn:9781234567890'
      )

      // Restore API key
      process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY = originalApiKey
    })
  })
})