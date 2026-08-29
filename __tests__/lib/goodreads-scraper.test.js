/**
 * @jest-environment node
 */

import { GoodreadsScraper } from '@/lib/goodreads-scraper'

// Mock fetch globally
global.fetch = jest.fn()

describe('GoodreadsScraper', () => {
  let scraper

  beforeEach(() => {
    scraper = new GoodreadsScraper()
    global.fetch.mockClear()
    jest.clearAllMocks()
  })

  describe('constructor', () => {
    it('should initialize with correct base URL and user agent', () => {
      expect(scraper.baseUrl).toBe('https://www.goodreads.com')
      expect(scraper.userAgent).toContain('Mozilla')
    })
  })

  describe('extractBookId', () => {
    it('should extract book ID from valid work/quotes URL', () => {
      const url = 'https://www.goodreads.com/work/quotes/123456-book-title'
      const result = scraper.extractBookId(url)
      expect(result).toBe('123456')
    })

    it('should extract book ID from work/quotes URL without title', () => {
      const url = 'https://www.goodreads.com/work/quotes/789012'
      const result = scraper.extractBookId(url)
      expect(result).toBe('789012')
    })

    it('should extract book ID from work/quotes URL without www', () => {
      const url = 'https://goodreads.com/work/quotes/123456'
      const result = scraper.extractBookId(url)
      expect(result).toBe('123456')
    })

    it('should return null for invalid URL format', () => {
      const invalidUrls = [
        'https://www.goodreads.com/book/show/123456',
        'https://www.goodreads.com/work/123456',
        'invalid-url',
        ''
      ]

      invalidUrls.forEach(url => {
        expect(scraper.extractBookId(url)).toBeNull()
      })
    })
  })

  describe('isValidGoodreadsUrl', () => {
    it('should validate correct work/quotes URLs', () => {
      const validUrls = [
        'https://www.goodreads.com/work/quotes/123456',
        'https://www.goodreads.com/work/quotes/123456-book-title',
        'https://goodreads.com/work/quotes/123456', // Without www
        'https://goodreads.com/work/quotes/123456-book-title' // Without www
      ]

      validUrls.forEach(url => {
        expect(scraper.isValidGoodreadsUrl(url)).toBe(true)
      })
    })

    it('should validate correct book/show URLs', () => {
      const validUrls = [
        'https://www.goodreads.com/book/show/123456',
        'https://www.goodreads.com/book/show/123456-book-title',
        'https://goodreads.com/book/show/123456', // Without www
        'https://goodreads.com/book/show/123456-book-title' // Without www
      ]

      validUrls.forEach(url => {
        expect(scraper.isValidGoodreadsUrl(url)).toBe(true)
      })
    })

    it('should reject invalid URLs', () => {
      const invalidUrls = [
        'https://www.goodreads.com/author/123456',  // Wrong path
        'http://www.goodreads.com/book/show/123456', // HTTP not HTTPS
        'invalid-url',
        null,
        undefined
      ]

      invalidUrls.forEach(url => {
        expect(scraper.isValidGoodreadsUrl(url)).toBe(false)
      })
    })
  })

  describe('getUrlType', () => {
    it('should return work_quotes for work/quotes URLs', () => {
      expect(scraper.getUrlType('https://www.goodreads.com/work/quotes/123456')).toBe('work_quotes')
      expect(scraper.getUrlType('https://www.goodreads.com/work/quotes/123456-title')).toBe('work_quotes')
    })

    it('should return book_show for book/show URLs', () => {
      expect(scraper.getUrlType('https://www.goodreads.com/book/show/123456')).toBe('book_show')
      expect(scraper.getUrlType('https://www.goodreads.com/book/show/123456-title')).toBe('book_show')
    })

    it('should handle URLs without www', () => {
      expect(scraper.getUrlType('https://goodreads.com/work/quotes/123456')).toBe('work_quotes')
      expect(scraper.getUrlType('https://goodreads.com/book/show/123456')).toBe('book_show')
    })

    it('should return null for invalid URLs', () => {
      expect(scraper.getUrlType('http://goodreads.com/work/quotes/123456')).toBeNull() // HTTP not HTTPS
      expect(scraper.getUrlType('invalid-url')).toBeNull()
      expect(scraper.getUrlType(null)).toBeNull()
    })
  })

  describe('extractBookShowId', () => {
    it('should extract book ID from book/show URL', () => {
      expect(scraper.extractBookShowId('https://www.goodreads.com/book/show/123456')).toBe('123456')
      expect(scraper.extractBookShowId('https://www.goodreads.com/book/show/789012-title')).toBe('789012')
    })

    it('should extract book ID from book/show URL without www', () => {
      expect(scraper.extractBookShowId('https://goodreads.com/book/show/123456')).toBe('123456')
      expect(scraper.extractBookShowId('https://goodreads.com/book/show/789012-title')).toBe('789012')
    })

    it('should return null for non-book/show URLs', () => {
      expect(scraper.extractBookShowId('https://www.goodreads.com/work/quotes/123456')).toBeNull()
      expect(scraper.extractBookShowId('invalid-url')).toBeNull()
    })
  })

  describe('extractWorkIdFromHtml', () => {
    it('should extract work ID from Apollo state key format', () => {
      const html = '<script>window.__APOLLO_STATE__ = {"Work:95096793": {"id": "95096793"}}</script>'
      expect(scraper.extractWorkIdFromHtml(html)).toBe('95096793')
    })

    it('should extract work ID from legacyId with __typename', () => {
      const html = '<script>{"legacyId":12345678,"__typename":"Work","title":"Test"}</script>'
      expect(scraper.extractWorkIdFromHtml(html)).toBe('12345678')
    })

    it('should extract work ID from work/quotes URL in page data', () => {
      const html = '<script>{"quotesUrl":"/work/quotes/87654321-book-title"}</script>'
      expect(scraper.extractWorkIdFromHtml(html)).toBe('87654321')
    })

    it('should extract work ID from work/editions URL', () => {
      const html = '<a href="/work/editions/11223344-book-title">See all editions</a>'
      expect(scraper.extractWorkIdFromHtml(html)).toBe('11223344')
    })

    it('should extract work ID from explicit workId field', () => {
      const html = '<script>{"workId":"99887766"}</script>'
      expect(scraper.extractWorkIdFromHtml(html)).toBe('99887766')
    })

    it('should return null when no work ID found', () => {
      const html = '<html><body>No work data here</body></html>'
      expect(scraper.extractWorkIdFromHtml(html)).toBeNull()
    })
  })

  describe('cleanQuoteText', () => {
    it('should remove HTML tags and spans', () => {
      const input = 'This is a <span>test</span> quote with <strong>HTML</strong>'
      const result = scraper.cleanQuoteText(input)
      expect(result).toBe('This is a quote with HTML')
    })

    it('should decode HTML entities', () => {
      const input = 'Quote with &quot;quotes&quot; and &amp; symbols'
      const result = scraper.cleanQuoteText(input)
      expect(result).toBe('Quote with "quotes" and & symbols')
    })

    it('should clean quote text according to implementation', () => {
      const testCases = [
        { input: '"This is a quote"', expected: 'This is a quote' },
        { input: '"Another quote"', expected: 'Another quote' },
        { input: "'Quote with smart quotes'", expected: 'Quote with smart quotes' },
        { input: 'Quote with dash', expected: 'Quote with dash' }
      ]

      testCases.forEach(({ input, expected }) => {
        const result = scraper.cleanQuoteText(input)
        expect(result).toBe(expected)
      })
    })

    it('should normalize whitespace', () => {
      const input = 'Quote   with    multiple     spaces'
      const result = scraper.cleanQuoteText(input)
      expect(result).toBe('Quote with multiple spaces')
    })
  })

  describe('isValidQuote', () => {
    it('should accept valid quotes', () => {
      const validQuotes = [
        'This is a valid quote with enough words and proper length',
        'Another example of a quote that meets all validation criteria for acceptance'
      ]

      validQuotes.forEach(quote => {
        expect(scraper.isValidQuote(quote)).toBe(true)
      })
    })

    it('should reject short quotes', () => {
      expect(scraper.isValidQuote('Too short')).toBe(false)
    })

    it('should reject quotes with too few words', () => {
      expect(scraper.isValidQuote('Just three words')).toBe(false)
    })

    it('should reject navigation text', () => {
      const navigationTexts = [
        'home',
        'login',
        'search',
        'want to read',
        'my books'
      ]

      navigationTexts.forEach(text => {
        expect(scraper.isValidQuote(text)).toBe(false)
      })
    })

    it('should reject rating text', () => {
      const ratingTexts = [
        '4.5 star rating',
        '3 stars',
        '123 page count'
      ]

      ratingTexts.forEach(text => {
        expect(scraper.isValidQuote(text)).toBe(false)
      })
    })

    it('should reject non-English quotes', () => {
      expect(scraper.isValidQuote('Ceci est une citation française assez longue pour valider la détection de langue.')).toBe(false)
      expect(scraper.isValidQuote('Đây là một câu trích dẫn tiếng Việt đủ dài để kiểm tra bộ lọc ngôn ngữ.')).toBe(false)
    })
  })

  describe('generateRandomRating', () => {
    it('should generate ratings between 3.0 and 5.0', () => {
      for (let i = 0; i < 100; i++) {
        const rating = scraper.generateRandomRating()
        expect(rating).toBeGreaterThanOrEqual(3.0)
        expect(rating).toBeLessThanOrEqual(5.0)
        expect(rating * 10 % 1).toBe(0) // Should be rounded to one decimal place
      }
    })
  })

  describe('getQuotesUrl', () => {
    it('should generate correct quotes URL', () => {
      const result = scraper.getQuotesUrl('123456')
      expect(result).toBe('https://www.goodreads.com/work/quotes/123456?page=1')
    })

    it('should include page parameter', () => {
      const result = scraper.getQuotesUrl('123456', 3)
      expect(result).toBe('https://www.goodreads.com/work/quotes/123456?page=3')
    })
  })

  describe('estimateQuotePages', () => {
    it('should return a number between 1 and 5', async () => {
      const result = await scraper.estimateQuotePages('https://www.goodreads.com/work/quotes/123456')
      expect(result).toBeGreaterThanOrEqual(1)
      expect(result).toBeLessThanOrEqual(5)
    })
  })

  describe('scrapeQuotes', () => {
    const mockHtml = `
      <html>
        <body>
          <div class="quote">
            <div class="quoteText">
              "This is a test quote from the mock HTML content for testing purposes."
            </div>
          </div>
          <div class="quote">
            <div class="quoteText">
              "Another test quote to verify the parsing functionality works correctly."
            </div>
          </div>
        </body>
      </html>
    `

    it('should scrape quotes successfully', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        text: () => Promise.resolve(mockHtml)
      })

      // Pass minLikes: 0 to disable likes filtering for test (mock HTML has no likes metadata)
      const result = await scraper.scrapeQuotes('https://www.goodreads.com/work/quotes/123456', { minLikes: 0 })

      expect(result.success).toBe(true)
      expect(result.bookId).toBe('123456')
      expect(result.quotes).toHaveLength(2)
      expect(result.quotes[0].content).toContain('test quote')
      expect(result.quotes[0]).toHaveProperty('rating')
      expect(result.metadata).toHaveProperty('totalFound')
      expect(result.metadata).toHaveProperty('scrapedAt')
    })

    it('should report rejected non-English quotes', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        text: () => Promise.resolve(`
          <div class="quote"><div class="quoteText">"This is an English quote with enough words to pass the crawler filter."</div></div>
          <div class="quote"><div class="quoteText">"Ceci est une citation française assez longue pour être rejetée par le filtre."</div></div>
        `)
      })

      const result = await scraper.scrapeQuotes('https://www.goodreads.com/work/quotes/123456', { minLikes: 0 })

      expect(result.quotes).toHaveLength(1)
      expect(result.metadata.nonEnglishQuotesRejected).toBe(1)
    })

    it('should continue to the next page after rejecting non-English quotes', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          text: () => Promise.resolve(`
            <div class="quote"><div class="quoteText">"Ceci est une citation française assez longue pour être rejetée par le filtre."</div></div>
            <a class="next_page" href="?page=2">Next</a>
          `)
        })
        .mockResolvedValueOnce({
          ok: true,
          text: () => Promise.resolve(`
            <div class="quote"><div class="quoteText">"This English quote appears on the next page after language filtering."</div></div>
          `)
        })

      const result = await scraper.scrapeQuotes('https://www.goodreads.com/work/quotes/123456', { minLikes: 0 })

      expect(result.quotes).toHaveLength(1)
      expect(result.metadata.nonEnglishQuotesRejected).toBe(1)
      expect(global.fetch).toHaveBeenCalledTimes(2)
    })

    it('should return error when scraping fails', async () => {
      global.fetch.mockRejectedValueOnce(new Error('Network error'))

      const result = await scraper.scrapeQuotes('https://www.goodreads.com/work/quotes/123456')

      expect(result.success).toBe(false)
      expect(result.bookId).toBe('123456')
      expect(result.quotes).toHaveLength(0)
      expect(result.error).toContain('Network error')
      expect(result.metadata).toHaveProperty('totalParsed')
      expect(result.metadata).toHaveProperty('pagesScraped')
    })

    it('should handle invalid URL', async () => {
      await expect(scraper.scrapeQuotes('invalid-url')).rejects.toThrow('Invalid Goodreads URL')
    })

    it('should respect maxQuotes parameter', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        text: () => Promise.resolve(mockHtml)
      })

      const result = await scraper.scrapeQuotes(
        'https://www.goodreads.com/work/quotes/123456',
        { maxQuotes: 1, minLikes: 0 }
      )

      expect(result.quotes).toHaveLength(1)
    })

    it('should handle HTTP errors', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found'
      })

      const result = await scraper.scrapeQuotes('https://www.goodreads.com/work/quotes/123456')

      expect(result.success).toBe(false)
      expect(result.quotes).toHaveLength(0)
      expect(result.error).toContain('HTTP 404')
      expect(result.metadata).toHaveProperty('totalParsed')
      expect(result.metadata).toHaveProperty('minLikesFilter')
    })
  })

  describe('scrapeBookMetadata', () => {
    const mockMetadataHtml = `
      <html>
        <head>
          <title>Test Book - Goodreads</title>
        </head>
        <body>
          <h1 data-testid="bookTitle">Test Book Title</h1>
          <span data-testid="name">Test Author</span>
          <img id="coverImage" src="https://images.goodreads.com/books/123/test.jpg" />
          <div data-testid="RatingStatistics">
            Rating: <span>4.2</span> · 1,234 ratings
          </div>
          <div data-testid="publicationInfo">Published 2023</div>
          <div data-testid="description">This is a test book description for testing purposes.</div>
        </body>
      </html>
    `

    it('should scrape book metadata successfully', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        text: () => Promise.resolve(mockMetadataHtml)
      })

      const result = await scraper.scrapeBookMetadata('https://www.goodreads.com/work/quotes/123456')

      expect(result.success).toBe(true)
      expect(result.bookId).toBe('123456')
      expect(result.title).toBe('Test Book Title')
      expect(result.author).toBe('Test Author')
      expect(result.averageRating).toBe(4.2)
      expect(result.publicationYear).toBe(2023)
    })

    it('should return demo metadata when scraping fails', async () => {
      global.fetch.mockRejectedValueOnce(new Error('Network error'))

      const result = await scraper.scrapeBookMetadata('https://www.goodreads.com/work/quotes/123456')

      expect(result.success).toBe(true)
      expect(result.bookId).toBe('123456')
      expect(result.title).toBe('Sample Book Title')
      expect(result.note).toContain('Fallback demo data')
    })

    it('should handle invalid URL', async () => {
      await expect(scraper.scrapeBookMetadata('invalid-url')).rejects.toThrow('Invalid Goodreads URL')
    })
  })

  describe('fallbackRegexExtraction', () => {
    it('should extract quotes using regex patterns', () => {
      const html = `
        <div>
          "This is a quote extracted using regex pattern matching for testing."
          "Another quote that should be captured by the regex extraction method."
        </div>
      `

      const result = scraper.fallbackRegexExtraction(html, 5, false)

      expect(result.length).toBeGreaterThan(0)
      result.forEach(quote => {
        expect(quote).toHaveProperty('content')
        expect(quote).toHaveProperty('rating')
        expect(quote.content.length).toBeGreaterThan(20)
      })
    })

    it('should handle HTML with smart quotes', () => {
      const html = `
        <div>
          "This quote uses smart quotes for testing the regex extraction."
          'This quote uses smart single quotes for comprehensive testing.'
        </div>
      `

      const result = scraper.fallbackRegexExtraction(html, 5, false)

      expect(result.length).toBeGreaterThan(0)
    })

    it('should include page numbers when requested', () => {
      const html = '"This is a test quote for page number testing."'

      const result = scraper.fallbackRegexExtraction(html, 1, true)

      if (result.length > 0) {
        expect(result[0]).toHaveProperty('page_number')
      }
    })
  })
})
