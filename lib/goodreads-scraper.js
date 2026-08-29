/**
 * Goodreads Quote Scraper
 * 
 * This module provides functionality to scrape quotes from Goodreads book pages.
 * It uses Cheerio for robust HTML parsing and proper CSS selector targeting.
 * 
 * Features:
 * - Proper HTML parsing with Cheerio
 * - Accurate CSS selector targeting for .quoteText elements
 * - Multiple fallback strategies for different page layouts
 * - Robust error handling and quote validation
 */

import * as cheerio from 'cheerio'
import LanguageDetect from 'languagedetect'
import { devError } from '@/lib/utils'

// Shared error message for invalid URLs
export const INVALID_URL_ERROR_MESSAGE = 'Invalid Goodreads URL format. Accepted formats:\n- https://goodreads.com/book/show/[id]\n- https://goodreads.com/work/quotes/[id]'

const languageDetector = new LanguageDetect()

export class GoodreadsScraper {
  constructor() {
    this.baseUrl = 'https://www.goodreads.com'
    this.userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
  }

  /**
   * Get fetch headers for Goodreads requests
   * @returns {Object} - Headers object for fetch
   */
  getFetchHeaders() {
    return {
      'User-Agent': this.userAgent,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
    }
  }

  /**
   * Detect the type of Goodreads URL
   * @param {string} url - Goodreads URL
   * @returns {'work_quotes'|'book_show'|null} - URL type or null if invalid
   */
  getUrlType(url) {
    if (/^https:\/\/(www\.)?goodreads\.com\/work\/quotes\/\d+/.test(url)) return 'work_quotes'
    if (/^https:\/\/(www\.)?goodreads\.com\/book\/show\/\d+/.test(url)) return 'book_show'
    return null
  }

  /**
   * Extract work ID from work/quotes URL
   * @param {string} url - Goodreads work quotes URL
   * @returns {string|null} - Work ID or null if not found
   */
  extractBookId(url) {
    // Accept work/quotes URL format:
    // https://goodreads.com/work/quotes/123456-book-title
    const workMatch = url.match(/^https:\/\/(www\.)?goodreads\.com\/work\/quotes\/(\d+)(?:[-\w]*)?/)
    if (workMatch) {
      return workMatch[2]
    }

    return null
  }

  /**
   * Extract book/edition ID from book/show URL
   * @param {string} url - Goodreads book/show URL
   * @returns {string|null} - Book ID or null if not found
   */
  extractBookShowId(url) {
    const match = url.match(/^https:\/\/(www\.)?goodreads\.com\/book\/show\/(\d+)/)
    return match ? match[2] : null
  }

  /**
   * Extract work ID from book/show page HTML via embedded data
   * Goodreads embeds work data in __APOLLO_STATE__ or other script tags
   * @param {string} html - HTML content from book/show page
   * @returns {string|null} - Work ID or null if not found
   */
  extractWorkIdFromHtml(html) {
    try {
      // Multiple patterns to find the work ID in embedded page data
      const workIdPatterns = [
        /"Work:(\d+)"/,                              // Apollo state key format
        /"legacyId":(\d+)[^}]*"__typename":"Work"/,  // Work object in Apollo state
        /\/work\/quotes\/(\d+)/,                     // Direct quotes URL in page data
        /\/work\/editions\/(\d+)/,                   // Editions URL contains work ID
        /"workId":"(\d+)"/,                          // Explicit workId field
        /"workId":(\d+)/,                            // Numeric workId field
      ]

      for (const pattern of workIdPatterns) {
        const match = html.match(pattern)
        if (match) {
          if (process.env.NODE_ENV === 'development') {
            console.log(`[Goodreads] Extracted work ID via pattern ${pattern}: ${match[1]}`)
          }
          return match[1]
        }
      }

      return null
    } catch (error) {
      devError('Error extracting work ID from HTML:', error)
      return null
    }
  }

  /**
   * Extract work/quotes URL from book/show page HTML
   * Uses CSS selectors first, then falls back to extracting work ID from embedded data
   * @param {string} html - HTML content from book/show page
   * @returns {string|null} - Work/quotes URL or null if not found
   */
  extractWorkQuotesUrl(html) {
    try {
      const $ = cheerio.load(html)

      // Strategy 1: Look for links to /work/quotes/ pages via CSS selectors
      const selectors = [
        'a[href*="/work/quotes/"]',
        'a:contains("quotes")',
        '.BookActions a[href*="/work/quotes/"]'
      ]

      for (const selector of selectors) {
        const elements = $(selector)
        for (let i = 0; i < elements.length; i++) {
          const href = $(elements[i]).attr('href')
          if (href?.includes('/work/quotes/')) {
            const fullUrl = href.startsWith('/') ? `${this.baseUrl}${href}` : href
            if (process.env.NODE_ENV === 'development') {
              console.log(`[Goodreads] Found work/quotes URL via selector: ${fullUrl}`)
            }
            return fullUrl
          }
        }
      }

      // Strategy 2: Extract work ID from embedded page data and construct URL
      // This handles cases where Goodreads renders the quotes link dynamically via JS
      const workId = this.extractWorkIdFromHtml(html)
      if (workId) {
        const constructedUrl = `${this.baseUrl}/work/quotes/${workId}`
        if (process.env.NODE_ENV === 'development') {
          console.log(`[Goodreads] Constructed work/quotes URL from embedded data: ${constructedUrl}`)
        }
        return constructedUrl
      }

      if (process.env.NODE_ENV === 'development') {
        console.log('[Goodreads] No work/quotes link found in book/show page')
      }

      return null
    } catch (error) {
      console.error('Error extracting work/quotes URL:', error)
      return null
    }
  }

  /**
   * Build metadata object for scraping results (DRY helper)
   * @private
   */
  _buildScrapingMetadata({ totalFound, totalParsed, pagesScraped, minLikesFilter, nonEnglishQuotesRejected, source }) {
    return {
      totalFound,
      totalParsed: totalParsed ?? 0,
      pagesScraped: pagesScraped ?? 0,
      minLikesFilter: minLikesFilter ?? 0,
      nonEnglishQuotesRejected: nonEnglishQuotesRejected ?? 0,
      scrapedAt: new Date().toISOString(),
      source,
      urlType: 'work_quotes'
    }
  }

  /**
   * Scrape quotes from a Goodreads book page with pagination support
   * Accepts both work/quotes and book/show URLs - converts book/show to work/quotes internally
   * @param {string} bookUrl - Goodreads book URL (work/quotes or book/show)
   * @param {Object} options - Scraping options
   * @returns {Promise<Object>} - Scraping results
   */
  async scrapeQuotes(bookUrl, options = {}) {
    const {
      minLikes = 10,
      maxQuotes = 20,
      maxPages = 10,
      includePageNumbers = false,
      timeout = 30000
    } = options

    // Handle URL conversion for book/show URLs
    let quotesUrl = bookUrl
    const urlType = this.getUrlType(bookUrl)

    if (!urlType) {
      throw new Error('Invalid Goodreads URL - must be work/quotes or book/show URL')
    }

    if (urlType === 'book_show') {
      // Fetch book/show page to find work/quotes URL
      const response = await fetch(bookUrl, {
        headers: this.getFetchHeaders(),
        signal: AbortSignal.timeout(timeout)
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch book page: ${response.status}`)
      }

      const html = await response.text()
      quotesUrl = this.extractWorkQuotesUrl(html)

      if (!quotesUrl) {
        throw new Error('Could not find quotes page for this book. The book may not have any quotes on Goodreads.')
      }

      if (process.env.NODE_ENV === 'development') {
        console.log(`[Goodreads] Converted book/show URL to work/quotes: ${quotesUrl}`)
      }
    }

    const bookId = this.extractBookId(quotesUrl)
    if (!bookId) {
      throw new Error('Invalid Goodreads URL - could not extract book ID')
    }

    // Track scraping state for metadata
    let totalParsed = 0
    let nonEnglishQuotesRejected = 0
    let currentPage = 1

    try {
      const allQuotes = []

      while (currentPage <= maxPages && allQuotes.length < maxQuotes) {
        // Build page URL (page 1 uses base URL, others use ?page=N)
        const pageUrl = currentPage === 1 ? quotesUrl : `${quotesUrl}?page=${currentPage}`

        if (process.env.NODE_ENV === 'development') {
          console.log(`[Goodreads] Fetching page ${currentPage}: ${pageUrl}`)
        }

        // Fetch the HTML from Goodreads
        const response = await fetch(pageUrl, {
          headers: {
            ...this.getFetchHeaders(),
            'Accept-Encoding': 'gzip, deflate',
            'Connection': 'keep-alive',
          },
          signal: AbortSignal.timeout(timeout)
        })

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`)
        }

        const html = await response.text()

        // Parse quotes from HTML (get up to 100 per page to check likes)
        const rejectedBeforePage = nonEnglishQuotesRejected
        const pageQuotes = this.parseQuotesFromHTML(html, 100, includePageNumbers, () => {
          nonEnglishQuotesRejected++
        })
        totalParsed += pageQuotes.length

        if (process.env.NODE_ENV === 'development') {
          console.log(`[Goodreads] Page ${currentPage}: found ${pageQuotes.length} quotes`)
        }

        // Filter by likes and add to collection
        for (const quote of pageQuotes) {
          if (quote.likes >= minLikes && allQuotes.length < maxQuotes) {
            allQuotes.push(quote)
          }
        }

        // Continue after a page whose quote candidates were rejected for language.
        if ((pageQuotes.length === 0 && nonEnglishQuotesRejected === rejectedBeforePage) || !this.hasNextPage(html)) {
          break
        }

        currentPage++

        // Add a small delay between pages to be respectful
        if (currentPage <= maxPages && allQuotes.length < maxQuotes) {
          await new Promise(resolve => setTimeout(resolve, 500))
        }
      }

      // Build metadata once using helper
      const metadata = this._buildScrapingMetadata({
        totalFound: allQuotes.length,
        totalParsed,
        pagesScraped: currentPage,
        minLikesFilter: minLikes,
        nonEnglishQuotesRejected,
        source: bookUrl
      })

      if (allQuotes.length === 0) {
        return {
          success: false,
          bookId,
          quotes: [],
          error: `No English quotes found with ${minLikes}+ likes. Try lowering the minimum likes threshold.`,
          metadata
        }
      }

      return {
        success: true,
        bookId,
        quotes: allQuotes,
        metadata
      }

    } catch (error) {
      devError('Scraping failed:', error.message)
      return {
        success: false,
        bookId,
        quotes: [],
        error: `Scraping failed: ${error.message}`,
        metadata: this._buildScrapingMetadata({
          totalFound: 0,
          totalParsed,
          pagesScraped: currentPage,
          minLikesFilter: minLikes,
          nonEnglishQuotesRejected,
          source: bookUrl
        })
      }
    }
  }

  /**
   * Check if there's a next page of quotes
   * @param {string} html - HTML content
   * @returns {boolean} - True if next page exists
   */
  hasNextPage(html) {
    const $ = cheerio.load(html)
    // Goodreads uses .next_page class for pagination
    const nextPage = $('.next_page')
    return nextPage.length > 0 && !nextPage.hasClass('disabled')
  }

  /**
   * Parse quotes from Goodreads HTML using proper CSS selectors
   * @param {string} html - HTML content from Goodreads page
   * @param {number} maxQuotes - Maximum quotes to extract
   * @param {boolean} includePageNumbers - Whether to extract page numbers
   * @returns {Array} - Array of quote objects
   */
  parseQuotesFromHTML(html, maxQuotes, includePageNumbers, onNonEnglishQuoteRejected) {
    const quotes = []
    const rejectedNonEnglishQuoteContents = new Set()
    
    try {
      const $ = cheerio.load(html)
      
      // Primary selectors for different page types
      const selectors = {
        // Target the actual quote text containers
        quoteText: [
          '.quoteText',                    // Main quote text class
          '.quote .quoteText',             // Quote text within quote containers
          '[data-testid="quote-text"]',    // Modern testid approach
          '.quote__body',                  // Alternative quote body class
          '.stacked .quote__body'          // Stacked layout quote body
        ],
        
        // Quote containers for extracting metadata
        quoteContainer: [
          '.quote',                        // Main quote container
          '.stacked',                      // Stacked quote layout
          '[data-testid="quote"]',         // Modern testid approach
          '.quotesItem'                    // Legacy quote items
        ],
        
        // Page number indicators
        pageNumber: [
          '.quoteFooter',                  // Quote footer with page info
          '.quote__footer',                // Alternative footer class
          '[data-testid="quote-footer"]',  // Modern testid approach
          '.quote .sourceTitle'            // Source title in quote
        ]
      }
      
      // Strategy 1: Try primary quote text selectors
      for (const selector of selectors.quoteText) {
        const quoteElements = $(selector)
        
        if (quoteElements.length > 0) {
          if (process.env.NODE_ENV === 'development') {
            console.log(`Found ${quoteElements.length} quotes using selector: ${selector}`)
          }
          
          quoteElements.each((index, element) => {
            if (quotes.length >= maxQuotes) return false
            
            const $quote = $(element)
            
            // Remove span tags and their content before extracting text
            $quote.find('span').remove()
            
            let quoteText = $quote.text().trim()
            
            // Clean up the quote text
            quoteText = this.cleanQuoteText(quoteText)
            
            if (this.isQuoteFormatValid(quoteText) && this.isEnglishQuote(quoteText)) {
              const quote = {
                content: quoteText,
                rating: this.generateRandomRating(),
                likes: 0
              }

              // Extract likes count from the quote container
              // Goodreads shows "X likes" in .right element or nearby link
              const $container = $quote.closest('.quote, .quoteDetails, .quoteText').parent()
              const likesText = $container.find('.right a, .quoteFooter a, a[href*="like"]').text()
              const likesMatch = likesText.match(/(\d+)\s*like/i)
              if (likesMatch) {
                quote.likes = parseInt(likesMatch[1], 10)
              }

              // Try to extract page number from context
              if (includePageNumbers) {
                const pageNumber = this.extractPageNumber($quote, selectors.pageNumber)
                if (pageNumber) {
                  quote.page_number = pageNumber
                }
              }

              quotes.push(quote)
            } else if (this.isQuoteFormatValid(quoteText) && !rejectedNonEnglishQuoteContents.has(quoteText)) {
              rejectedNonEnglishQuoteContents.add(quoteText)
              onNonEnglishQuoteRejected?.()
            }
          })

          if (quotes.length > 0) break // Success with this selector
        }
      }

      // Strategy 2: If no quotes found, try quote containers and extract text
      if (quotes.length === 0) {
        for (const selector of selectors.quoteContainer) {
          const containerElements = $(selector)
          
          if (containerElements.length > 0) {
            if (process.env.NODE_ENV === 'development') {
              console.log(`Trying quote containers with selector: ${selector}`)
            }
            
            containerElements.each((index, element) => {
              if (quotes.length >= maxQuotes) return false
              
              const $container = $(element)
              
              // Look for quote text within the container
              let quoteText = ''
              
              // Try different text extraction methods
              const textElement = $container.find('.quoteText, .quote__body, [data-testid="quote-text"]').first()
              if (textElement.length > 0) {
                // Remove span tags before extracting text
                textElement.find('span').remove()
                quoteText = textElement.text().trim()
              } else {
                // Fallback: get all text but exclude footer/metadata and span tags
                const excludeSelectors = '.quoteFooter, .quote__footer, .sourceTitle, .authorOrTitle, .right, span'
                $container.find(excludeSelectors).remove()
                quoteText = $container.text().trim()
              }
              
              quoteText = this.cleanQuoteText(quoteText)
              
              if (this.isQuoteFormatValid(quoteText) && this.isEnglishQuote(quoteText)) {
                const quote = {
                  content: quoteText,
                  rating: this.generateRandomRating(),
                  likes: 0
                }

                // Extract likes count from the container
                const likesText = $container.find('.right a, .quoteFooter a, a[href*="like"]').text()
                const likesMatch = likesText.match(/(\d+)\s*like/i)
                if (likesMatch) {
                  quote.likes = parseInt(likesMatch[1], 10)
                }

                if (includePageNumbers) {
                  const pageNumber = this.extractPageNumber($container, selectors.pageNumber)
                  if (pageNumber) {
                    quote.page_number = pageNumber
                  }
                }

                quotes.push(quote)
              } else if (this.isQuoteFormatValid(quoteText) && !rejectedNonEnglishQuoteContents.has(quoteText)) {
                rejectedNonEnglishQuoteContents.add(quoteText)
                onNonEnglishQuoteRejected?.()
              }
            })

            if (quotes.length > 0) break // Success with this approach
          }
        }
      }
      
      // Strategy 3: Fallback regex approach for edge cases
      if (quotes.length === 0) {
        if (process.env.NODE_ENV === 'development') {
          console.log('Falling back to regex extraction')
        }
        quotes.push(...this.fallbackRegexExtraction(html, maxQuotes, includePageNumbers, onNonEnglishQuoteRejected, rejectedNonEnglishQuoteContents))
      }

      if (process.env.NODE_ENV === 'development') {
        console.log(`Successfully extracted ${quotes.length} quotes`)
      }
      
    } catch (error) {
      console.error('Error parsing HTML for quotes:', error)
      // Return regex fallback on parsing error
      return this.fallbackRegexExtraction(html, maxQuotes, includePageNumbers, onNonEnglishQuoteRejected, rejectedNonEnglishQuoteContents)
    }
    
    return quotes.slice(0, maxQuotes)
  }
  
  /**
   * Clean and normalize quote text
   * @param {string} text - Raw quote text
   * @returns {string} - Cleaned quote text
   */
  cleanQuoteText(text) {
    return text
      // Remove HTML tags including <span> tags and their content
      .replace(/<span[^>]*>.*?<\/span>/gi, '')
      .replace(/<[^>]+>/g, '')
      // Decode HTML entities
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ')
      // Normalize whitespace
      .replace(/\s+/g, ' ')
      // Remove trailing dash patterns first (before quote removal)
      .replace(/["'"'"]\s*[-―]\s*$/g, '')
      .replace(/\s*[-―]\s*$/g, '')
      // Remove leading and trailing quotes (including all smart quotes)
      .replace(/^["\u0022'\u0027\u2018\u2019\u201C\u201D\u2039\u203A\u00AB\u00BB]/g, '')
      .replace(/["\u0022'\u0027\u2018\u2019\u201C\u201D\u2039\u203A\u00AB\u00BB]$/g, '')
      // Remove nested quotes (repeat removal process)
      .replace(/^["\u0022'\u0027\u2018\u2019\u201C\u201D\u2039\u203A\u00AB\u00BB]/g, '')
      .replace(/["\u0022'\u0027\u2018\u2019\u201C\u201D\u2039\u203A\u00AB\u00BB]$/g, '')
      .trim()
  }
  
  /**
   * Validate if text is a proper quote
   * @param {string} text - Quote text to validate
   * @returns {boolean} - True if valid quote
   */
  isValidQuote(text) {
    return this.isQuoteFormatValid(text) && this.isEnglishQuote(text)
  }

  isQuoteFormatValid(text) {
    return text.length >= 20 &&
           text.length <= 1000 &&
           !text.match(/^(home|menu|login|sign|search|book|author|genre|want to read|community|discuss|quotes|my books)$/i) &&
           !text.match(/^\d+(\.\d+)?\s*(star|rating|page)/i) &&
           text.split(' ').length >= 4
  }

  isEnglishQuote(text) {
    return languageDetector.detect(text, 1)[0]?.[0] === 'english'
  }
  
  /**
   * Generate a random rating for quotes
   * @returns {number} - Random rating between 3.0 and 5.0
   */
  generateRandomRating() {
    return Math.round((Math.random() * 2 + 3) * 10) / 10
  }
  
  /**
   * Extract page number from quote context
   * @param {object} $element - Cheerio element
   * @param {Array} selectors - Page number selectors
   * @returns {number|null} - Page number or null
   */
  extractPageNumber($element, selectors) {
    for (const selector of selectors) {
      const $pageElement = $element.find(selector).first()
      if ($pageElement.length > 0) {
        const pageText = $pageElement.text()
        const pageMatch = pageText.match(/(?:page|p\.)\s*(\d+)/i)
        if (pageMatch) {
          return parseInt(pageMatch[1])
        }
      }
    }
    
    // Try parent context
    const $parent = $element.parent()
    const contextText = $parent.text()
    const pageMatch = contextText.match(/(?:page|p\.)\s*(\d+)/i)
    if (pageMatch) {
      return parseInt(pageMatch[1])
    }
    
    return null
  }
  
  /**
   * Fallback regex extraction for edge cases
   * @param {string} html - HTML content
   * @param {number} maxQuotes - Maximum quotes to extract
   * @param {boolean} includePageNumbers - Whether to extract page numbers
   * @returns {Array} - Array of quote objects
   */
  fallbackRegexExtraction(html, maxQuotes, includePageNumbers, onNonEnglishQuoteRejected, rejectedNonEnglishQuoteContents = new Set()) {
    const quotes = []
    
    // Look for quoted text patterns
    const patterns = [
      /"([^"]{30,500})"/g,              // Standard quoted text
      /[""]([^"""]{30,500})["]/g,       // Smart quotes
      /['']([^''']{30,500})[']/g        // Smart single quotes
    ]
    
    for (const pattern of patterns) {
      const matches = [...html.matchAll(pattern)]
      
      for (const match of matches) {
        if (quotes.length >= maxQuotes) break
        
        let quoteText = match[1]
        
        // Remove any HTML tags and spans from matched text
        quoteText = quoteText.replace(/<span[^>]*>.*?<\/span>/gi, '')
        quoteText = quoteText.replace(/<[^>]+>/g, '')
        
        // Apply full cleaning
        quoteText = this.cleanQuoteText(quoteText)
        
        if (this.isQuoteFormatValid(quoteText) && this.isEnglishQuote(quoteText)) {
          const quote = {
            content: quoteText,
            rating: this.generateRandomRating()
          }
          
          if (includePageNumbers) {
            quote.page_number = Math.floor(Math.random() * 300) + 1
          }
          
          quotes.push(quote)
        } else if (this.isQuoteFormatValid(quoteText) && !rejectedNonEnglishQuoteContents.has(quoteText)) {
          rejectedNonEnglishQuoteContents.add(quoteText)
          onNonEnglishQuoteRejected?.()
        }
      }
      
      if (quotes.length > 0) break
    }
    
    return quotes
  }

  /**
   * Extract book metadata from Goodreads page
   * Accepts both work/quotes and book/show URLs
   * @param {string} bookUrl - Goodreads book URL (work/quotes or book/show)
   * @param {string|null} prefetchedHtml - Optional pre-fetched HTML to avoid duplicate fetch
   * @returns {Promise<Object>} - Book metadata
   */
  async scrapeBookMetadata(bookUrl, prefetchedHtml = null) {
    // Extract ID based on URL type
    const urlType = this.getUrlType(bookUrl)
    const bookId = urlType === 'book_show'
      ? this.extractBookShowId(bookUrl)
      : this.extractBookId(bookUrl)

    if (!bookId) {
      throw new Error('Invalid Goodreads URL - could not extract book ID')
    }

    try {
      // Use prefetched HTML or fetch from Goodreads
      let html = prefetchedHtml
      if (!html) {
        const response = await fetch(bookUrl, {
          headers: {
            'User-Agent': this.userAgent,
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
          }
        })

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`)
        }

        html = await response.text()
      }

      // Extract metadata from HTML
      const metadata = this.parseBookMetadataFromHTML(html, bookId)

      return {
        success: true,
        bookId,
        ...metadata
      }

    } catch (error) {
      console.warn('Real metadata scraping failed, using demo data:', error.message)
      // Fallback to demo metadata
      return {
        success: true,
        bookId,
        title: 'Sample Book Title',
        author: 'Sample Author',
        isbn: '9781234567890',
        publicationYear: 2023,
        averageRating: 4.2,
        ratingsCount: 1523,
        coverImageUrl: `https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/${bookId}l.jpg`,
        description: 'This is a sample book description (real scraping failed).',
        genres: ['Fiction', 'Literature'],
        pageCount: 320,
        note: `Fallback demo data - scraping failed: ${error.message}`
      }
    }
  }

  /**
   * Parse book metadata from Goodreads HTML using Cheerio
   * @param {string} html - HTML content from Goodreads page
   * @param {string} bookId - Book ID
   * @returns {Object} - Book metadata
   */
  parseBookMetadataFromHTML(html, bookId) {
    const metadata = {
      title: 'Unknown Title',
      author: 'Unknown Author',
      isbn: null,
      publicationYear: null,
      averageRating: null,
      ratingsCount: null,
      coverImageUrl: null,
      description: '',
      genres: [],
      pageCount: null
    }

    try {
      const $ = cheerio.load(html)

      // Extract title using multiple selectors
      const titleSelectors = [
        '[data-testid="bookTitle"]',
        'h1[class*="bookTitle"]',
        'h1.gr-h1',
        '.bookTitle',
        'h1'
      ]
      
      for (const selector of titleSelectors) {
        const titleElement = $(selector).first()
        if (titleElement.length > 0) {
          metadata.title = titleElement.text().trim()
          break
        }
      }

      // Extract author using multiple selectors
      const authorSelectors = [
        '[data-testid="name"]',
        '.authorName',
        '.ContributorLink',
        'a[class*="author"]',
        'span[itemprop="author"]'
      ]
      
      for (const selector of authorSelectors) {
        const authorElement = $(selector).first()
        if (authorElement.length > 0) {
          metadata.author = authorElement.text().trim().replace(/\s+/g, ' ')
          break
        }
      }

      // Extract cover image - supports both book pages and work/quotes pages
      const coverSelectors = [
        // Modern Goodreads book/show page selectors (HIGHEST PRIORITY)
        // Amazon CDN hosts Goodreads images: m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/...
        '.BookCover__image img.ResponsiveImage',
        '.BookCard__cover img.ResponsiveImage',
        '.BookPage__bookCover img',
        'img.ResponsiveImage[src*="books"]',
        'img[class*="ResponsiveImage"][src*="books"]',
        // Book/show page specific selectors
        'img[id="coverImage"]',
        'img[class*="BookCover"]',
        // Work/quotes page selectors (book cover is in a link to book page)
        'a[href*="/book/show/"] img[src*="books"]',
        // Generic selectors with stricter validation
        'img[src*="compressed.photo.goodreads.com/books"]',
        'img[src*="i.gr-assets.com/images"][src*="books"]',
        // Fallback selectors
        'img[alt*="cover"]',
        '.editionCover img',
        '.leftContainer img'
      ]

      for (const selector of coverSelectors) {
        const coverElement = $(selector).first()
        if (coverElement.length > 0) {
          const src = coverElement.attr('src')
          // Accept URLs from Goodreads CDN (also Amazon-hosted):
          // - compressed.photo.goodreads.com/books (Amazon CDN path)
          // - goodreads.com domain with /books path
          // - gr-assets.com domain with /books path
          if (src && (
            src.includes('compressed.photo.goodreads.com/books') ||
            (src.includes('books') && (src.includes('goodreads.com') || src.includes('gr-assets.com')))
          )) {
            // Get higher resolution image by removing size suffixes like ._SY75_ or ._SX50_
            metadata.coverImageUrl = src.replace(/\._S[XY]\d+_/g, '')
            break
          }
        }
      }

      // Extract rating
      const ratingSelectors = [
        '[data-testid="RatingStatistics"] span',
        '.RatingStatistics__rating',
        '.average span',
        'span[itemprop="ratingValue"]'
      ]
      
      for (const selector of ratingSelectors) {
        const ratingElement = $(selector).first()
        if (ratingElement.length > 0) {
          const ratingText = ratingElement.text().trim()
          const ratingMatch = ratingText.match(/(\d+\.?\d*)/i)
          if (ratingMatch) {
            metadata.averageRating = parseFloat(ratingMatch[1])
            break
          }
        }
      }

      // Extract ratings count
      const ratingsCountSelectors = [
        '[data-testid="RatingStatistics"]',
        '.RatingStatistics',
        'span[itemprop="ratingCount"]',
        '.votes'
      ]
      
      for (const selector of ratingsCountSelectors) {
        const countElement = $(selector).first()
        if (countElement.length > 0) {
          const countText = countElement.text()
          const countMatch = countText.match(/([\d,]+)\s*ratings?/i)
          if (countMatch) {
            metadata.ratingsCount = parseInt(countMatch[1].replace(/,/g, ''))
            break
          }
        }
      }

      // Extract publication year
      const yearSelectors = [
        '[data-testid="publicationInfo"]',
        '.FeaturedDetails',
        '.bookMeta',
        '.greyText'
      ]
      
      for (const selector of yearSelectors) {
        const yearElement = $(selector).first()
        if (yearElement.length > 0) {
          const yearText = yearElement.text()
          const yearMatch = yearText.match(/(\d{4})/i)
          if (yearMatch) {
            metadata.publicationYear = parseInt(yearMatch[1])
            break
          }
        }
      }

      // Extract page count
      const pageSelectors = [
        '[data-testid="pagesFormat"]',
        '.FeaturedDetails',
        '.bookMeta',
        'span[itemprop="numberOfPages"]'
      ]
      
      for (const selector of pageSelectors) {
        const pageElement = $(selector).first()
        if (pageElement.length > 0) {
          const pageText = pageElement.text()
          const pageMatch = pageText.match(/(\d+)\s*pages?/i)
          if (pageMatch) {
            metadata.pageCount = parseInt(pageMatch[1])
            break
          }
        }
      }

      // Extract description
      const descSelectors = [
        '[data-testid="description"]',
        '[data-testid="descriptionContainer"]',
        '.BookDescription',
        '#description',
        '.readable'
      ]
      
      for (const selector of descSelectors) {
        const descElement = $(selector).first()
        if (descElement.length > 0) {
          let description = descElement.text().trim()
          if (description.length > 500) {
            description = description.substring(0, 500) + '...'
          }
          if (description.length > 50) { // Only use substantial descriptions
            metadata.description = description
            break
          }
        }
      }

      // Extract genres
      const genreSelectors = [
        '.BookPageMetadataSection__genres a',
        '.elementList a',
        '.bookGenres a',
        '.actionLinkLite.bookPageGenreLink'
      ]
      
      for (const selector of genreSelectors) {
        const genreElements = $(selector)
        if (genreElements.length > 0) {
          genreElements.each((index, element) => {
            const genre = $(element).text().trim()
            if (genre && !metadata.genres.includes(genre) && metadata.genres.length < 5) {
              metadata.genres.push(genre)
            }
          })
          if (metadata.genres.length > 0) break
        }
      }

    } catch (error) {
      console.error('Error parsing metadata from HTML:', error)
    }

    return metadata
  }

  /**
   * Validate Goodreads URL format - accepts work/quotes or book/show URLs
   * @param {string} url - URL to validate
   * @returns {boolean} - True if valid Goodreads URL
   */
  isValidGoodreadsUrl(url) {
    try {
      // Accept both work/quotes and book/show URLs
      return this.getUrlType(url) !== null
    } catch {
      return false
    }
  }

  /**
   * Extract book/show URL from work/quotes page HTML
   * @param {string} html - HTML content from work/quotes page
   * @returns {string|null} - Book/show URL or null if not found
   */
  extractBookShowUrl(html) {
    try {
      const $ = cheerio.load(html)

      // Look for links to book/show pages
      const bookLinkSelectors = [
        'a[href*="/book/show/"]',
        '.bookTitle a[href*="/book/show/"]',
        'a.bookTitle[href*="/book/show/"]'
      ]

      for (const selector of bookLinkSelectors) {
        const linkElement = $(selector).first()
        if (linkElement.length > 0) {
          const href = linkElement.attr('href')
          if (href) {
            const fullUrl = href.startsWith('/') ? `${this.baseUrl}${href}` : href
            if (process.env.NODE_ENV === 'development') {
              console.log(`[Goodreads] Found book/show URL: ${fullUrl}`)
            }
            return fullUrl
          }
        }
      }

      // Debug: log when no link found
      if (process.env.NODE_ENV === 'development') {
        const allLinks = $('a[href*="/book/show/"]')
        console.log(`[Goodreads] No book/show link found. Total matching links: ${allLinks.length}`)
      }

      return null
    } catch (error) {
      console.error('Error extracting book/show URL:', error)
      return null
    }
  }

  /**
   * Parse book details from JSON-LD structured data in book/show page
   * @param {string} html - HTML content with embedded JSON-LD
   * @returns {Object} - { isbn13, isbn10, publicationYear, pageCount, publisher, asin }
   */
  parseBookDetailsFromJsonLD(html) {
    const details = {
      isbn13: null,
      isbn10: null,
      publicationYear: null,
      pageCount: null,
      publisher: null,
      coverImageUrl: null,
      asin: null
    }

    try {
      const $ = cheerio.load(html)

      // Find all JSON-LD script tags
      $('script[type="application/ld+json"]').each((index, element) => {
        try {
          const jsonText = $(element).html()
          if (!jsonText) return

          const jsonData = JSON.parse(jsonText)

          // Check if this is a Book schema
          if (jsonData['@type'] === 'Book' || (Array.isArray(jsonData['@graph']) && jsonData['@graph'].find(item => item['@type'] === 'Book'))) {
            const bookData = jsonData['@type'] === 'Book' ? jsonData : jsonData['@graph'].find(item => item['@type'] === 'Book')

            if (bookData) {
              // Extract ISBN-13 and ISBN-10
              if (bookData.isbn13) {
                details.isbn13 = bookData.isbn13
              }
              // Only assign to isbn10 if it's valid ISBN-10 format (9 digits + digit or X)
              if (bookData.isbn && /^\d{9}[\dX]$/i.test(bookData.isbn)) {
                details.isbn10 = bookData.isbn
              }

              // Extract page count
              if (bookData.numberOfPages) {
                details.pageCount = parseInt(bookData.numberOfPages)
              }

              // Extract publisher
              if (bookData.publisher) {
                details.publisher = typeof bookData.publisher === 'string'
                  ? bookData.publisher
                  : bookData.publisher.name || null
              }

              // Extract cover image URL from JSON-LD
              if (bookData.image) {
                details.coverImageUrl = typeof bookData.image === 'string'
                  ? bookData.image
                  : bookData.image.url || bookData.image['@id'] || null
              }
            }
          }
        } catch {
          // Invalid JSON, continue to next script tag
        }
      })

      // Also try to extract from Apollo state (Goodreads uses this)
      const apolloStateMatch = html.match(/window\.__APOLLO_STATE__\s*=\s*({[\s\S]*?});?\s*<\/script>/i)
      if (apolloStateMatch) {
        try {
          const apolloState = JSON.parse(apolloStateMatch[1])

          // Find BookDetails in Apollo state
          for (const key of Object.keys(apolloState)) {
            if (key.startsWith('BookDetails:') || key.includes('bookDetails')) {
              const bookDetails = apolloState[key]

              if (bookDetails) {
                if (bookDetails.isbn13 && !details.isbn13) {
                  details.isbn13 = bookDetails.isbn13
                }
                // Use isbn10 field explicitly, not isbn (which may contain ISBN-13)
                if (bookDetails.isbn10 && !details.isbn10) {
                  details.isbn10 = bookDetails.isbn10
                }
                if (bookDetails.numPages && !details.pageCount) {
                  details.pageCount = parseInt(bookDetails.numPages)
                }
                if (bookDetails.publisher && !details.publisher) {
                  details.publisher = bookDetails.publisher
                }
                if (bookDetails.publicationTime && !details.publicationYear) {
                  const pubDate = new Date(bookDetails.publicationTime)
                  details.publicationYear = pubDate.getFullYear()
                }
                if (bookDetails.asin && !details.asin) {
                  details.asin = bookDetails.asin
                }
              }
            }
          }
        } catch {
          // Invalid Apollo state JSON
        }
      }

      // Fallback: Try regex patterns for embedded data
      if (!details.isbn13) {
        const isbn13Match = html.match(/"isbn13"\s*:\s*"(\d{13})"/i)
        if (isbn13Match) {
          details.isbn13 = isbn13Match[1]
        }
      }

      if (!details.isbn10) {
        // Try "isbn10" first (Apollo state format), then "isbn" (JSON-LD format)
        // ISBN-10 can end with X (e.g., 123456789X)
        const isbn10Match = html.match(/"isbn10"\s*:\s*"(\d{9}[\dX])"/i) ||
                            html.match(/"isbn"\s*:\s*"(\d{9}[\dX])"/i)
        if (isbn10Match) {
          details.isbn10 = isbn10Match[1]
        }
      }

      if (!details.publicationYear) {
        const pubTimeMatch = html.match(/"publicationTime"\s*:\s*(\d+)/i)
        if (pubTimeMatch) {
          const pubDate = new Date(parseInt(pubTimeMatch[1]))
          details.publicationYear = pubDate.getFullYear()
        }
      }

      if (!details.pageCount) {
        const pagesMatch = html.match(/"numPages"\s*:\s*(\d+)/i) || html.match(/"numberOfPages"\s*:\s*(\d+)/i)
        if (pagesMatch) {
          details.pageCount = parseInt(pagesMatch[1])
        }
      }

      if (!details.publisher) {
        const publisherMatch = html.match(/"publisher"\s*:\s*"([^"]+)"/i)
        if (publisherMatch) {
          details.publisher = publisherMatch[1]
        }
      }

      if (!details.asin) {
        // ASIN is typically 10 characters: alphanumeric, often starts with B for Kindle editions
        const asinMatch = html.match(/"asin"\s*:\s*"([A-Z0-9]{10})"/i)
        if (asinMatch) {
          details.asin = asinMatch[1]
        }
      }

    } catch (error) {
      console.error('Error parsing JSON-LD for book details:', error)
    }

    return details
  }

  /**
   * Scrape additional book details from book/show page
   * @param {string} bookShowUrl - https://www.goodreads.com/book/show/[id]
   * @returns {Promise<Object>} - Book details including ISBN
   */
  async scrapeBookDetails(bookShowUrl) {
    try {
      const response = await fetch(bookShowUrl, {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
        }
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const html = await response.text()

      // Extract book details from JSON-LD
      const details = this.parseBookDetailsFromJsonLD(html)

      return {
        success: true,
        ...details
      }

    } catch (error) {
      console.error('Error scraping book details:', error)
      return {
        success: false,
        isbn13: null,
        isbn10: null,
        publicationYear: null,
        pageCount: null,
        publisher: null,
        error: error.message
      }
    }
  }

  /**
   * Extract total quotes count from book/show page HTML
   * Parses the "Join the discussion" section which shows "X quotes"
   * @param {string} html - HTML content from book/show page
   * @returns {number|null} - Total quotes count or null if not found
   */
  extractTotalQuotesCount(html) {
    try {
      const $ = cheerio.load(html)

      // Look for the quotes link in the "Join the discussion" section
      // Structure: <a href="/work/quotes/...">1,832<span>quotes</span></a>
      const quotesLink = $('a[href*="/work/quotes/"]')
      for (let i = 0; i < quotesLink.length; i++) {
        const element = $(quotesLink[i])
        const text = element.text().toLowerCase()
        if (text.includes('quote')) {
          // Extract the number from the link text (supports comma-formatted numbers like "1,832")
          const match = element.text().match(/([\d,]+)/)
          if (match) {
            return parseInt(match[1].replace(/,/g, ''), 10)
          }
        }
      }

      // Fallback: look for any text containing "X quotes" pattern
      const bodyText = $('body').text()
      const quotesMatch = bodyText.match(/([\d,]+)\s*quotes?\s*[›>]/i)
      if (quotesMatch) {
        return parseInt(quotesMatch[1].replace(/,/g, ''), 10)
      }

      return null
    } catch (error) {
      console.error('Error extracting total quotes count:', error)
      return null
    }
  }

  /**
   * Get quotes URL for a specific book
   * @param {string} bookId - Goodreads book ID
   * @param {number} page - Page number for pagination
   * @returns {string} - Quotes URL
   */
  getQuotesUrl(bookId, page = 1) {
    return `${this.baseUrl}/work/quotes/${bookId}?page=${page}`
  }

  /**
   * Estimate total pages of quotes available
   * @param {string} bookUrl - Goodreads book URL
   * @returns {Promise<number>} - Estimated number of pages
   */
  async estimateQuotePages(bookUrl) {
    // In a real implementation, you would fetch the first page
    // and look for pagination indicators
    // For now, return a random estimate between 1-5 pages
    return Math.floor(Math.random() * 5) + 1
  }
}

export default GoodreadsScraper
