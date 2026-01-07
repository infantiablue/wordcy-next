import {
  extractBaseTitle,
  extractFirstAuthor,
  calculateEditionSimilarity,
  findByIdentifiers
} from '@/lib/book-similarity'

// Mock Supabase client for testing findByIdentifiers
const createMockSupabase = (returnData) => ({
  from: () => ({
    select: () => ({
      eq: () => ({
        limit: () => ({
          maybeSingle: () => Promise.resolve({ data: returnData, error: null })
        })
      })
    })
  })
})

describe('book-similarity', () => {
  describe('extractBaseTitle', () => {
    it('should extract base title before colon', () => {
      expect(extractBaseTitle('Deep Work: Rules for Focused Success')).toBe('deep work')
    })

    it('should extract base title before dash', () => {
      expect(extractBaseTitle('Nudge - Improving Decisions')).toBe('nudge')
    })

    it('should extract base title before en-dash', () => {
      expect(extractBaseTitle('Nudge – The Final Edition')).toBe('nudge')
    })

    it('should return full normalized title if no separator', () => {
      expect(extractBaseTitle('Atomic Habits')).toBe('atomic habits')
    })

    it('should handle empty string', () => {
      expect(extractBaseTitle('')).toBe('')
    })

    it('should handle null/undefined', () => {
      expect(extractBaseTitle(null)).toBe('')
      expect(extractBaseTitle(undefined)).toBe('')
    })

    it('should normalize text (lowercase, remove extra spaces)', () => {
      expect(extractBaseTitle('The  7  Habits: Of Highly Effective People')).toBe('the 7 habits')
    })
  })

  describe('extractFirstAuthor', () => {
    it('should extract first author from comma-separated list', () => {
      expect(extractFirstAuthor('Richard H. Thaler, Cass R. Sunstein')).toBe('richard h thaler')
    })

    it('should extract first author from "and" separated list', () => {
      expect(extractFirstAuthor('Richard Thaler and Cass Sunstein')).toBe('richard thaler')
    })

    it('should extract first author from ampersand separated list', () => {
      expect(extractFirstAuthor('Richard Thaler & Cass Sunstein')).toBe('richard thaler')
    })

    it('should handle single author', () => {
      expect(extractFirstAuthor('Cal Newport')).toBe('cal newport')
    })

    it('should remove periods from author name', () => {
      expect(extractFirstAuthor('J.K. Rowling')).toBe('jk rowling')
    })

    it('should handle empty string', () => {
      expect(extractFirstAuthor('')).toBe('')
    })

    it('should handle null/undefined', () => {
      expect(extractFirstAuthor(null)).toBe('')
      expect(extractFirstAuthor(undefined)).toBe('')
    })
  })

  describe('calculateEditionSimilarity', () => {
    it('should return high similarity for same book different editions', () => {
      const book1 = { title: 'Nudge', author: 'Richard Thaler' }
      const book2 = { title: 'Nudge: Improving Decisions About Health, Wealth', author: 'Richard H. Thaler, Cass R. Sunstein' }

      const result = calculateEditionSimilarity(book1, book2)

      expect(result.similarity).toBeGreaterThan(0.8)
      expect(result.isEditionMatch).toBe(true)
    })

    it('should return low similarity for different books by same author', () => {
      const book1 = { title: 'Misbehaving', author: 'Richard Thaler' }
      const book2 = { title: 'Nudge', author: 'Richard Thaler' }

      const result = calculateEditionSimilarity(book1, book2)

      expect(result.similarity).toBeLessThan(0.8)
      expect(result.isEditionMatch).toBe(false)
    })

    it('should return zero similarity for different authors', () => {
      const book1 = { title: 'Deep Work', author: 'Cal Newport' }
      const book2 = { title: 'Deep Work', author: 'Someone Else' }

      const result = calculateEditionSimilarity(book1, book2)

      expect(result.similarity).toBe(0)
      expect(result.isEditionMatch).toBe(false)
    })

    it('should detect edition match when one title contains the other', () => {
      const book1 = { title: 'Deep Work', author: 'Cal Newport' }
      const book2 = { title: 'Deep Work: Rules for Focused Success in a Distracted World', author: 'Cal Newport' }

      const result = calculateEditionSimilarity(book1, book2)

      expect(result.isEditionMatch).toBe(true)
      expect(result.similarity).toBeGreaterThan(0.85)
    })

    it('should match identical books', () => {
      const book1 = { title: 'Atomic Habits', author: 'James Clear' }
      const book2 = { title: 'Atomic Habits', author: 'James Clear' }

      const result = calculateEditionSimilarity(book1, book2)

      expect(result.similarity).toBeGreaterThan(0.9)
      expect(result.isEditionMatch).toBe(true)
    })

    it('should handle case differences', () => {
      const book1 = { title: 'ATOMIC HABITS', author: 'JAMES CLEAR' }
      const book2 = { title: 'atomic habits', author: 'james clear' }

      const result = calculateEditionSimilarity(book1, book2)

      expect(result.similarity).toBeGreaterThan(0.9)
    })
  })

  describe('findByIdentifiers', () => {
    const mockBook = {
      id: 'test-uuid',
      title: 'Deep Work',
      author: 'Cal Newport',
      google_books_id: 'abc123',
      isbn_13: '9781455586691'
    }

    it('should find book by google_books_id', async () => {
      const supabase = createMockSupabase(mockBook)
      const result = await findByIdentifiers(supabase, { googleBooksId: 'abc123' })

      expect(result.match).toEqual(mockBook)
      expect(result.matchType).toBe('google_books_id')
    })

    it('should find book by isbn_13', async () => {
      const supabase = createMockSupabase(mockBook)
      const result = await findByIdentifiers(supabase, { isbn13: '9781455586691' })

      expect(result.match).toEqual(mockBook)
      expect(result.matchType).toBe('isbn_13')
    })

    it('should return null when no identifiers provided', async () => {
      const supabase = createMockSupabase(null)
      const result = await findByIdentifiers(supabase, { title: 'Deep Work', author: 'Cal Newport' })

      expect(result.match).toBeNull()
      expect(result.matchType).toBeNull()
    })

    it('should return null when no match found', async () => {
      const supabase = createMockSupabase(null)
      const result = await findByIdentifiers(supabase, { googleBooksId: 'nonexistent' })

      expect(result.match).toBeNull()
      expect(result.matchType).toBeNull()
    })

    it('should prioritize google_books_id over isbn_13', async () => {
      // Create a mock that tracks which identifier was used
      let usedIdentifier = null
      const trackingSupabase = {
        from: () => ({
          select: () => ({
            eq: (field, value) => {
              usedIdentifier = field
              return {
                limit: () => ({
                  maybeSingle: () => Promise.resolve({ data: mockBook, error: null })
                })
              }
            }
          })
        })
      }

      await findByIdentifiers(trackingSupabase, {
        googleBooksId: 'abc123',
        isbn13: '9781455586691'
      })

      expect(usedIdentifier).toBe('google_books_id')
    })
  })
})
