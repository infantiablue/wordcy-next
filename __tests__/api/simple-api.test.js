/**
 * @jest-environment node
 */

// Basic test to verify API testing setup works
describe('API Testing Setup', () => {
  it('should have Jest configured correctly', () => {
    expect(1 + 1).toBe(2)
  })

  it('should have environment variables set up', () => {
    expect(process.env.NEXT_PUBLIC_SUPABASE_URL).toBe('https://test.supabase.co')
    expect(process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY).toBe('test-google-books-key')
  })

  it('should be able to mock fetch', () => {
    const mockFetch = jest.fn()
    global.fetch = mockFetch
    
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ test: 'data' })
    })

    expect(mockFetch).toBeDefined()
    expect(typeof mockFetch).toBe('function')
  })
})