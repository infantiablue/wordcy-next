/**
 * @jest-environment node
 */

// Mock fetch globally
global.fetch = jest.fn()

describe('/api/books/search', () => {
  let GET

  beforeAll(async () => {
    const module = await import('@/app/api/books/search/route')
    GET = module.GET
  })

  beforeEach(() => {
    fetch.mockClear()
    jest.clearAllMocks()
  })

  afterEach(() => {
    jest.resetAllMocks()
  })

  describe('GET /api/books/search', () => {
    it('should return 400 if query parameter is missing', async () => {
      const request = new Request('http://localhost:3000/api/books/search')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Query parameter is required')
    })

    it('should successfully fetch books from Google Books API with API key', async () => {
      const mockGoogleBooksResponse = {
        kind: 'books#volumes',
        totalItems: 1,
        items: [
          {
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
        ]
      }

      fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockGoogleBooksResponse
      })

      const request = new Request('http://localhost:3000/api/books/search?q=test&maxResults=5')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(mockGoogleBooksResponse)
      expect(fetch).toHaveBeenCalledWith(
        'https://www.googleapis.com/books/v1/volumes?q=test&maxResults=5&key=test-google-books-key'
      )
    })

    it('should return mock data when Google Books API fails', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
      fetch.mockRejectedValueOnce(new Error('Network error'))

      const request = new Request('http://localhost:3000/api/books/search?q=test')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.kind).toBe('books#volumes')
      expect(data.totalItems).toBe(3)
      expect(data.items).toHaveLength(3)
      expect(data.items[0].volumeInfo.title).toBe('The Great Gatsby')
      consoleSpy.mockRestore()
    })

    it('should properly encode query parameters', async () => {
      const mockGoogleBooksResponse = {
        kind: 'books#volumes',
        totalItems: 0,
        items: []
      }

      fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockGoogleBooksResponse
      })

      const request = new Request('http://localhost:3000/api/books/search?q=test%20book%20with%20spaces')
      await GET(request)

      expect(fetch).toHaveBeenCalledWith(
        'https://www.googleapis.com/books/v1/volumes?q=test%20book%20with%20spaces&maxResults=10&key=test-google-books-key'
      )
    })
  })
})