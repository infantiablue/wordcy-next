'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/components/auth-provider'
import Link from 'next/link'
import Image from 'next/image'

const DefaultBookCover = ({ title, author, width = 60, height = 90 }) => (
  <div 
    className="flex flex-col justify-between p-2 bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 text-white rounded-lg shadow-lg relative overflow-hidden"
    style={{ width, height, minWidth: width, minHeight: height }}
  >
    {/* Decorative pattern overlay */}
    <div className="absolute inset-0 opacity-10">
      <div className="absolute top-1 left-1 w-1.5 h-1.5 border border-white rounded-full"></div>
      <div className="absolute top-2 right-1 w-1 h-1 border border-white rotate-45"></div>
      <div className="absolute bottom-3 left-1 w-1 h-1 border border-white"></div>
      <div className="absolute bottom-1 right-1 w-0.5 h-0.5 bg-white rounded-full"></div>
    </div>
    
    {/* Content */}
    <div className="relative z-10">
      <div className="text-[6px] font-medium opacity-75 mb-0.5">BOOK</div>
      <h3 className="text-[7px] font-bold leading-tight line-clamp-3">
        {title || 'Book Title'}
      </h3>
    </div>
    
    <div className="relative z-10">
      <div className="text-[5px] opacity-75 mb-0.5">by</div>
      <div className="text-[6px] font-medium line-clamp-2">
        {author || 'Author Name'}
      </div>
    </div>
  </div>
)

export default function ExplorePage() {
  const { user, supabase } = useAuth()
  const [quotes, setQuotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedAuthor, setSelectedAuthor] = useState('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [savingQuoteId, setSavingQuoteId] = useState(null)
  const [categories, setCategories] = useState([])
  const [authors, setAuthors] = useState([])
  const [searchTimeout, setSearchTimeout] = useState(null)

  useEffect(() => {
    loadCategories()
    loadAuthors()
  }, [])

  useEffect(() => {
    // Debounce search
    if (searchTimeout) {
      clearTimeout(searchTimeout)
    }
    
    const timeout = setTimeout(() => {
      setPage(1)
      loadQuotes()
    }, searchQuery ? 500 : 0)
    
    setSearchTimeout(timeout)
    
    return () => clearTimeout(timeout)
  }, [searchQuery, selectedCategory, selectedAuthor])

  useEffect(() => {
    loadQuotes()
  }, [page])

  const loadCategories = async () => {
    try {
      const response = await fetch('/api/crawled-quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'get_categories' })
      })
      const data = await response.json()
      if (response.ok) {
        setCategories(data.categories || [])
      }
    } catch (error) {
      console.error('Error loading categories:', error)
    }
  }

  const loadAuthors = async () => {
    try {
      const response = await fetch('/api/crawled-quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'get_authors' })
      })
      const data = await response.json()
      if (response.ok) {
        setAuthors(data.authors || [])
      }
    } catch (error) {
      console.error('Error loading authors:', error)
    }
  }

  const loadQuotes = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '12'
      })
      
      if (selectedCategory !== 'all') {
        params.append('category', selectedCategory)
      }
      
      if (selectedAuthor !== 'all') {
        params.append('author', selectedAuthor)
      }
      
      if (searchQuery.trim()) {
        params.append('search', searchQuery.trim())
      }

      const response = await fetch(`/api/crawled-quotes?${params}`)
      const data = await response.json()
      
      if (response.ok) {
        setQuotes(data.quotes || [])
        setTotalPages(data.totalPages || 1)
      } else {
        console.error('Error loading quotes:', data.error)
        setQuotes([])
      }
    } catch (error) {
      console.error('Error loading quotes:', error)
      setQuotes([])
    } finally {
      setLoading(false)
    }
  }

  const saveQuote = async (crawledQuote) => {
    if (!user || !supabase) {
      alert('Please sign in to save quotes')
      return
    }

    setSavingQuoteId(crawledQuote.id)
    try {
      // First, check if book exists or create it
      const { data: existingBook } = await supabase
        .from('books')
        .select('*')
        .eq('title', crawledQuote.book_title)
        .eq('author', crawledQuote.author)
        .single()

      let bookId
      if (existingBook) {
        bookId = existingBook.id
      } else {
        // Create new book
        const { data: newBook, error: bookInsertError } = await supabase
          .from('books')
          .insert([{
            title: crawledQuote.book_title,
            author: crawledQuote.author,
            cover_url: crawledQuote.book_cover_url,
            thumbnail_url: crawledQuote.book_cover_url,
            google_books_id: crawledQuote.goodreads_book_id,
            isbn: crawledQuote.isbn
          }])
          .select()
          .single()

        if (bookInsertError) {
          console.error('Error creating book:', bookInsertError)
          alert('Failed to save book information')
          return
        }
        bookId = newBook.id
      }

      // Save the quote
      const { error: quoteError } = await supabase
        .from('quotes')
        .insert([{
          user_id: user.id,
          book_id: bookId,
          content: crawledQuote.content,
          page_number: crawledQuote.page_number,
          is_public: true // Default to public for discovered quotes
        }])

      if (quoteError) {
        console.error('Error saving quote:', quoteError)
        alert('Failed to save quote')
        return
      }

      alert('Quote saved to your collection!')
    } catch (error) {
      console.error('Error saving quote:', error)
      alert('Failed to save quote')
    } finally {
      setSavingQuoteId(null)
    }
  }

  const clearFilters = () => {
    setSearchQuery('')
    setSelectedCategory('all')
    setSelectedAuthor('all')
    setPage(1)
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              Explore Quotes
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Discover inspiring quotes from the most read books and save them to your personal collection
            </p>
          </div>

          {/* Filters */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {/* Search */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Search Quotes
                </label>
                <input
                  type="text"
                  placeholder="Search quotes, books, or authors..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                           bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                           focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Category Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Category
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                           bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                           focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">All Categories</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              {/* Author Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Author
                </label>
                <select
                  value={selectedAuthor}
                  onChange={(e) => setSelectedAuthor(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                           bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                           focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">All Authors</option>
                  {authors.map((author) => (
                    <option key={author} value={author}>
                      {author}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Filter Actions */}
            <div className="flex justify-between items-center">
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {loading ? 'Loading...' : `${quotes.length} quotes found`}
              </div>
              
              {(searchQuery || selectedCategory !== 'all' || selectedAuthor !== 'all') && (
                <button
                  onClick={clearFilters}
                  className="px-4 py-2 text-sm bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 
                           rounded-md hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
            </div>
          )}

          {/* Quotes Grid */}
          {!loading && quotes.length > 0 && (
            <>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-8">
                {quotes.map((quote) => (
                  <div
                    key={quote.id}
                    className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start space-x-4 mb-4">
                      {/* Book Cover */}
                      <div className="flex-shrink-0">
                        {quote.book_cover_url ? (
                          <div className="relative">
                            <Image
                              src={quote.book_cover_url}
                              alt={quote.book_title}
                              width={60}
                              height={90}
                              className="rounded-lg shadow-sm object-cover"
                              onError={(e) => {
                                // Hide broken image and show fallback
                                e.target.style.display = 'none'
                                if (e.target.nextSibling) {
                                  e.target.nextSibling.style.display = 'block'
                                }
                              }}
                            />
                            <div style={{ display: 'none' }}>
                              <DefaultBookCover 
                                title={quote.book_title} 
                                author={quote.author} 
                                width={60} 
                                height={90} 
                              />
                            </div>
                          </div>
                        ) : (
                          <DefaultBookCover 
                            title={quote.book_title} 
                            author={quote.author} 
                            width={60} 
                            height={90} 
                          />
                        )}
                      </div>

                      {/* Book Info */}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 dark:text-white text-sm line-clamp-2 mb-1">
                          {quote.book_title}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                          by {quote.author}
                        </p>
                        <span className="inline-block px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-xs rounded-full">
                          {quote.category}
                        </span>
                      </div>
                    </div>

                    {/* Quote Content */}
                    <blockquote className="text-gray-700 dark:text-gray-300 italic mb-4 line-clamp-4">
                      "{quote.content}"
                    </blockquote>

                    {/* Save Button */}
                    {user ? (
                      <button
                        onClick={() => saveQuote(quote)}
                        disabled={savingQuoteId === quote.id}
                        className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 
                                 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium
                                 flex items-center justify-center space-x-2"
                      >
                        {savingQuoteId === quote.id ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                            <span>Saving...</span>
                          </>
                        ) : (
                          <>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            <span>Save to Collection</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <Link
                        href="/auth/login"
                        className="w-full px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 
                                 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors text-sm font-medium
                                 text-center block"
                      >
                        Sign in to Save
                      </Link>
                    )}
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center items-center space-x-4">
                  <button
                    onClick={() => setPage(Math.max(1, page - 1))}
                    disabled={page === 1}
                    className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 
                             text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700
                             disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Previous
                  </button>
                  
                  <span className="text-gray-600 dark:text-gray-400">
                    Page {page} of {totalPages}
                  </span>
                  
                  <button
                    onClick={() => setPage(Math.min(totalPages, page + 1))}
                    disabled={page === totalPages}
                    className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 
                             text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700
                             disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}

          {/* Empty State */}
          {!loading && quotes.length === 0 && (
            <div className="text-center py-12">
              <svg className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                No quotes found
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                {searchQuery || selectedCategory !== 'all' || selectedAuthor !== 'all'
                  ? 'Try adjusting your search filters or search terms.'
                  : 'No quotes have been crawled yet. Check back later or contact the admin.'}
              </p>
              {(searchQuery || selectedCategory !== 'all' || selectedAuthor !== 'all') && (
                <button
                  onClick={clearFilters}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Clear Filters
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}