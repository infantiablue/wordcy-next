'use client'

import { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useToast } from '@/hooks/useToast'
import { GoogleBooksAPI, searchBooksAutocomplete } from '@/lib/google-books'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { DuplicateCheckModal } from '@/components/duplicate-check-modal'
import { SimilarBookModal } from '@/components/similar-book-modal'
import { devError } from '@/lib/utils'

// Initial state for book data - used in multiple places
const INITIAL_BOOK_DATA = {
  title: '',
  author: '',
  coverUrl: '',
  thumbnailUrl: '',
  googleBooksId: '',
  isbn: '',
  isbn13: '',
  publicationYear: '',
  pageCount: '',
  publisher: ''
}

// Debounce delay for book search (in milliseconds)
const SEARCH_DEBOUNCE_DELAY = 300

export default function NewQuotePage() {
  const { user, supabase } = useAuth()
  const { showSuccess, showError } = useToast()
  const router = useRouter()
  const searchParams = useSearchParams()
  const searchContainerRef = useRef(null)
  const autoFillShownRef = useRef(false)
  const abortControllerRef = useRef(null) // For canceling in-flight requests
  const [formData, setFormData] = useState({
    content: '',
    pageNumber: '',
    isPublic: true
  })
  const [bookData, setBookData] = useState(INITIAL_BOOK_DATA)
  const [bookSearchQuery, setBookSearchQuery] = useState('')
  const [bookSuggestions, setBookSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [apiError, setApiError] = useState(false)
  const [manualEntry, setManualEntry] = useState(false)
  const [uploadedCover, setUploadedCover] = useState(null)
  const [uploadingCover, setUploadingCover] = useState(false)
  const [lastSearchQuery, setLastSearchQuery] = useState('') // Track last search to prevent duplicate searches
  const [searchError, setSearchError] = useState(null) // Track search error messages
  const [showDuplicateModal, setShowDuplicateModal] = useState(false)
  const [duplicateResults, setDuplicateResults] = useState(null)
  const [checkingDuplicates, setCheckingDuplicates] = useState(false)
  const [selectedBookId, setSelectedBookId] = useState(null) // Track actual book ID for duplicate check
  const [showSimilarBookModal, setShowSimilarBookModal] = useState(false)
  const [similarBooks, setSimilarBooks] = useState([])
  const [pendingQuoteContent, setPendingQuoteContent] = useState(null) // Store quote content while waiting for book selection

  // Helper: Insert book into database
  const insertBook = async (bookDataToInsert) => {
    const { data, error } = await supabase
      .from('books')
      .insert([{
        title: bookDataToInsert.title,
        author: bookDataToInsert.author,
        cover_url: bookDataToInsert.coverUrl,
        thumbnail_url: bookDataToInsert.thumbnailUrl,
        google_books_id: bookDataToInsert.googleBooksId,
        isbn: bookDataToInsert.isbn?.trim() || null,
        isbn_13: bookDataToInsert.isbn13?.trim() || null,
        publication_year: bookDataToInsert.publicationYear ? parseInt(bookDataToInsert.publicationYear) : null,
        page_count: bookDataToInsert.pageCount ? parseInt(bookDataToInsert.pageCount) : null,
        publisher: bookDataToInsert.publisher?.trim() || null
      }])
      .select()
      .single()
    return { data, error }
  }

  // Helper: Insert quote and add to user's collection
  const insertQuoteWithSave = async (bookId, content, pageNumber, isPublic) => {
    const { data: newQuote, error: quoteError } = await supabase
      .from('quotes')
      .insert([{
        user_id: user.id,
        book_id: bookId,
        content,
        page_number: pageNumber ? parseInt(pageNumber) : null,
        is_public: isPublic
      }])
      .select('id')
      .single()

    if (quoteError) return { data: null, error: quoteError }

    const { error: saveError } = await supabase
      .from('user_saves')
      .insert({ user_id: user.id, quote_id: newQuote.id })

    if (saveError) devError('Error saving to collection:', saveError)

    return { data: newQuote, error: null }
  }

  // Auto-fill book data from URL parameter
  useEffect(() => {
    const bookId = searchParams.get('bookId')
    if (bookId && user && supabase && !autoFillShownRef.current) {
      const fetchBookData = async (bookId) => {
        try {
          const { data: book, error } = await supabase
            .from('books')
            .select('*')
            .eq('id', bookId)
            .single()

          if (error) {
            console.error('Error fetching book:', error)
            showError('Failed to load book information')
            return
          }

          if (book) {
            // Auto-fill book data
            setBookData({
              title: book.title,
              author: book.author,
              coverUrl: book.cover_url || '',
              thumbnailUrl: book.thumbnail_url || '',
              googleBooksId: book.google_books_id || '',
              isbn: book.isbn || '',
              isbn13: book.isbn_13 || '',
              publicationYear: book.publication_year || '',
              pageCount: book.page_count || '',
              publisher: book.publisher || ''
            })

            // Set the book ID for duplicate checking
            setSelectedBookId(book.id)

            // Switch to search mode (not manual entry) to show the book as selected
            setManualEntry(false)
            setBookSearchQuery(`${book.title} by ${book.author}`)
            setLastSearchQuery(`${book.title} by ${book.author}`)

            // Show success message only once
            showSuccess(`Book "${book.title}" selected automatically`)
            autoFillShownRef.current = true
          }
        } catch (error) {
          console.error('Error fetching book data:', error)
          showError('Failed to load book information')
        }
      }
      
      fetchBookData(bookId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, user, supabase])

  useEffect(() => {
    // Trim the query for comparison to prevent whitespace-only changes from triggering searches
    const trimmedQuery = bookSearchQuery.trim()
    const trimmedLastQuery = lastSearchQuery.trim()

    // Only search if the trimmed query has actually changed
    if (trimmedQuery !== trimmedLastQuery) {
      // Debounce search to avoid too many API calls
      const timeoutId = setTimeout(() => {
        // Validate query length (minimum 3 characters, maximum 100)
        if (trimmedQuery.length >= 3 && trimmedQuery.length <= 100) {
          searchBooks()
        } else if (trimmedQuery.length > 0 && trimmedQuery.length < 3) {
          setSearchError('Please enter at least 3 characters')
          setBookSuggestions([])
          setShowSuggestions(false)
          setLoading(false)
          setApiError(false)
        } else if (trimmedQuery.length > 100) {
          setSearchError('Search query is too long (max 100 characters)')
          setBookSuggestions([])
          setShowSuggestions(false)
          setLoading(false)
          setApiError(false)
        } else {
          setSearchError(null)
          setBookSuggestions([])
          setShowSuggestions(false)
          setLoading(false)
          setApiError(false)
        }
      }, SEARCH_DEBOUNCE_DELAY)

      return () => clearTimeout(timeoutId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookSearchQuery, lastSearchQuery])

  // Handle click outside to close suggestions
  useEffect(() => {
    function handleClickOutside(event) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setShowSuggestions(false)
        setLastSearchQuery('') // Reset to allow re-searching
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const searchBooks = async () => {
    // Cancel any in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    // Create new AbortController for this request
    abortControllerRef.current = new AbortController()

    setLoading(true)
    setApiError(false)
    setSearchError(null)
    setShowSuggestions(false) // Hide suggestions while loading

    try {
      // Use enhanced search that prioritizes user books, crawled books, then Google Books
      const queryParams = new URLSearchParams({
        q: bookSearchQuery.trim(), // Trim query before sending
        maxResults: 5,
        userId: user?.id
      })

      const response = await fetch(`/api/books/search-enhanced?${queryParams}`, {
        signal: abortControllerRef.current.signal
      })

      if (!response.ok) {
        if (response.status === 400) {
          setSearchError('Invalid search query')
        } else if (response.status >= 500) {
          setSearchError('Server error. Please try again later.')
        } else {
          setSearchError('Search failed. Please try again.')
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      const suggestions = data.results || []

      // Distinguish between no results and fallback
      if (suggestions.length === 0) {
        setSearchError('No books found. Try a different search or enter details manually.')
        setBookSuggestions([])
        setShowSuggestions(false)
      } else if (suggestions.length > 0 && suggestions[0].book.source === 'fallback') {
        setSearchError('No books found. Try a different search or enter details manually.')
        setBookSuggestions([])
        setShowSuggestions(false)
        setApiError(true)
      } else {
        setBookSuggestions(suggestions)
        setShowSuggestions(true)
        setSearchError(null)
      }

      setLastSearchQuery(bookSearchQuery.trim()) // Store trimmed value for consistency
    } catch (error) {
      // Ignore abort errors (user typed more before request completed)
      if (error.name === 'AbortError') {
        return
      }

      devError('Error searching books:', error)
      setApiError(true)

      // Only try fallback if we haven't set a specific error message
      if (!searchError) {
        setSearchError('Search temporarily unavailable. Please try manual entry.')
      }

      // Fallback to original Google Books search
      try {
        const fallbackSuggestions = await searchBooksAutocomplete(bookSearchQuery.trim())
        if (fallbackSuggestions && fallbackSuggestions.length > 0) {
          setBookSuggestions(fallbackSuggestions)
          setShowSuggestions(true)
          setSearchError(null)
          setApiError(false) // Clear API error flag when fallback succeeds
        }
      } catch (fallbackError) {
        devError('Fallback search also failed:', fallbackError)
        // Error message already set above
      }
      setLastSearchQuery(bookSearchQuery.trim()) // Store trimmed value for consistency
    } finally {
      setLoading(false)
    }
  }

  const selectBook = (suggestion) => {
    const book = suggestion.book
    setBookData({
      title: book.title,
      author: book.author,
      coverUrl: book.coverUrl || '',
      thumbnailUrl: book.thumbnailUrl || '',
      googleBooksId: book.googleBooksId || '',
      isbn: book.isbn || '',
      // New metadata fields from search results
      isbn13: book.isbn13 || book.isbn || '',
      publicationYear: book.publicationYear || '',
      pageCount: book.pageCount || '',
      publisher: book.publisher || ''
    })
    // Set book ID if available (from user collection or explore)
    setSelectedBookId(book.id || null)
    setBookSearchQuery(suggestion.label)
    setLastSearchQuery(suggestion.label) // Sync to prevent auto-search when book is selected
    setShowSuggestions(false)
    setApiError(false) // Clear any API errors since user selected a book
    setSearchError(null) // Clear search error message
  }

  const handleManualBookEntry = () => {
    setBookData(INITIAL_BOOK_DATA)
    setBookSearchQuery('')
    setLastSearchQuery('')
    setShowSuggestions(false)
    setUploadedCover(null)
    setSelectedBookId(null)
  }

  const handleManualEntryToggle = (checked) => {
    setManualEntry(checked)
    if (checked) {
      // Switch to manual entry mode - preserve auto-filled data if present
      const hasAutoFilledData = bookData.title && bookData.author
      if (!hasAutoFilledData) {
        handleManualBookEntry()
      }
    } else {
      // Switch back to search mode - only clear if not auto-filled
      const bookId = searchParams.get('bookId')
      if (!bookId) {
        setBookData(INITIAL_BOOK_DATA)
        setBookSearchQuery('')
        setLastSearchQuery('')
        setUploadedCover(null)
        setShowSuggestions(false)
        setSelectedBookId(null)
      }
    }
  }

  const handleCoverUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      showError('Please select an image file')
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      showError('File size must be less than 5MB')
      return
    }

    // Check image dimensions
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)

    img.onload = async () => {
      // Clean up object URL to prevent memory leak
      URL.revokeObjectURL(objectUrl)

      if (img.width < 200 || img.height < 300) {
        showError('Image must be at least 200x300 pixels')
        return
      }

      setUploadingCover(true)
      try {
        if (supabase) {
          const fileExt = file.name.split('.').pop()
          const fileName = `${user.id}-${Date.now()}.${fileExt}`
          const filePath = `book-covers/${fileName}`

          const { error: uploadError } = await supabase.storage
            .from('book-covers')
            .upload(filePath, file)

          if (uploadError) {
            console.error('Error uploading cover:', uploadError)
            showError('Failed to upload book cover')
            return
          }

          const { data: { publicUrl } } = supabase.storage
            .from('book-covers')
            .getPublicUrl(filePath)

          setUploadedCover(publicUrl)
          setBookData(prev => ({ ...prev, coverUrl: publicUrl, thumbnailUrl: publicUrl }))
        }
      } catch (error) {
        console.error('Error uploading cover:', error)
        showError('Failed to upload book cover')
      } finally {
        setUploadingCover(false)
      }
    }

    img.onerror = () => {
      // Clean up object URL on error too
      URL.revokeObjectURL(objectUrl)
      showError('Invalid image file')
    }

    img.src = objectUrl
  }

  const trimQuoteContent = (content) => {
    if (!content) return ''
    
    // First trim whitespace
    let trimmed = content.trim()
    
    // Remove surrounding double quotes
    if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
      trimmed = trimmed.slice(1, -1).trim()
    }
    
    // Remove surrounding single quotes
    if (trimmed.startsWith("'") && trimmed.endsWith("'")) {
      trimmed = trimmed.slice(1, -1).trim()
    }
    
    // Remove surrounding smart quotes
    if ((trimmed.startsWith('\u201C') && trimmed.endsWith('\u201D')) || 
        (trimmed.startsWith('\u2018') && trimmed.endsWith('\u2019'))) {
      trimmed = trimmed.slice(1, -1).trim()
    }
    
    return trimmed
  }

  const DefaultBookCover = ({ title, author, width = 200, height = 300 }) => (
    <div 
      className="flex flex-col justify-between p-4 bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 text-white rounded-lg shadow-lg relative overflow-hidden"
      style={{ width, height, minWidth: width, minHeight: height }}
    >
      {/* Decorative pattern overlay */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-4 left-4 w-8 h-8 border-2 border-white rounded-full"></div>
        <div className="absolute top-8 right-6 w-4 h-4 border border-white rotate-45"></div>
        <div className="absolute bottom-12 left-6 w-6 h-6 border border-white"></div>
        <div className="absolute bottom-6 right-4 w-3 h-3 bg-white rounded-full"></div>
      </div>
      
      {/* Content */}
      <div className="relative z-10">
        <div className="text-xs font-medium opacity-75 mb-2">BOOK</div>
        <h3 className="text-sm font-bold leading-tight mb-1 line-clamp-4">
          {title || 'Book Title'}
        </h3>
      </div>
      
      <div className="relative z-10">
        <div className="text-xs opacity-75 mb-1">by</div>
        <div className="text-xs font-medium line-clamp-2">
          {author || 'Author Name'}
        </div>
      </div>
    </div>
  )

  // Core save logic - can accept an optional book ID to use instead of creating new
  const saveQuote = async (overrideBookId = null) => {
    setSaving(true)
    try {
      const trimmedContent = pendingQuoteContent || trimQuoteContent(formData.content)

      let bookId = overrideBookId

      if (!bookId) {
        // First, check for exact book match
        const { data: existingBook } = await supabase
          .from('books')
          .select('*')
          .eq('title', bookData.title)
          .eq('author', bookData.author)
          .single()

        if (existingBook) {
          bookId = existingBook.id
        } else {
          // Check for similar books before creating a new one
          try {
            const response = await fetch('/api/books/find-similar', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                title: bookData.title,
                author: bookData.author,
                autoMerge: false // Always show modal to let user choose
              })
            })
            const result = await response.json()

            // Show modal for user to choose if similar books found
            if (result.similarBooks && result.similarBooks.length > 0) {
              setSimilarBooks(result.similarBooks)
              setPendingQuoteContent(trimmedContent)
              setShowSimilarBookModal(true)
              setSaving(false)
              return // Wait for user decision
            }
          } catch (err) {
            // If similar book check fails, proceed with creating new book
            console.warn('Similar book check failed, proceeding with new book:', err)
          }

          // No similar books found or API failed - create new book
          if (!bookId) {
            const { data: newBook, error: bookInsertError } = await insertBook(bookData)

            if (bookInsertError) {
              devError('Error inserting book:', bookInsertError)
              showError('Failed to save book information')
              return
            }
            bookId = newBook.id
          }
        }
      }

      // Insert the quote and add to user's collection
      const { error: quoteError } = await insertQuoteWithSave(
        bookId,
        trimmedContent,
        formData.pageNumber,
        formData.isPublic
      )

      if (quoteError) {
        devError('Error inserting quote:', quoteError)
        showError('Failed to save quote')
        return
      }

      // Clear pending state
      setPendingQuoteContent(null)
      showSuccess('Quote saved successfully!')
      router.push('/quotes')
    } catch (error) {
      devError('Error saving quote:', error)
      showError('Failed to save quote')
    } finally {
      setSaving(false)
    }
  }

  // Handler for selecting a similar book from the modal
  const handleSelectSimilarBook = async (book) => {
    setShowSimilarBookModal(false)
    await saveQuote(book.id)
  }

  // Handler for creating a new book despite similar ones existing
  const handleCreateNewBook = async () => {
    setShowSimilarBookModal(false)
    setSaving(true)
    try {
      const trimmedContent = pendingQuoteContent || trimQuoteContent(formData.content)

      // Create the new book directly
      const { data: newBook, error: bookInsertError } = await insertBook(bookData)

      if (bookInsertError) {
        devError('Error inserting book:', bookInsertError)
        showError('Failed to save book information')
        return
      }

      // Insert the quote and add to user's collection
      const { error: quoteError } = await insertQuoteWithSave(
        newBook.id,
        trimmedContent,
        formData.pageNumber,
        formData.isPublic
      )

      if (quoteError) {
        devError('Error inserting quote:', quoteError)
        showError('Failed to save quote')
        return
      }

      setPendingQuoteContent(null)
      showSuccess('Quote saved successfully!')
      router.push('/quotes')
    } catch (error) {
      devError('Error saving quote:', error)
      showError('Failed to save quote')
    } finally {
      setSaving(false)
    }
  }

  // Handler for saving an existing quote instead of creating new
  const handleSaveExisting = async (quoteId) => {
    setSaving(true)
    try {
      const { error } = await supabase
        .from('user_saves')
        .insert({ user_id: user.id, quote_id: quoteId })

      if (error && error.code !== '23505') { // Ignore duplicate key error
        throw error
      }

      showSuccess('Quote saved to your collection!')
      router.push('/quotes')
    } catch (error) {
      console.error('Error saving existing quote:', error)
      showError('Failed to save quote')
    } finally {
      setSaving(false)
      setShowDuplicateModal(false)
    }
  }

  // Handler for proceeding with adding user's own version
  const handleAddAnyway = async () => {
    setShowDuplicateModal(false)
    await saveQuote()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!user || !supabase) {
      showError('Please sign in to create quotes')
      return
    }

    const trimmedContent = trimQuoteContent(formData.content)

    if (!trimmedContent || !bookData.title.trim() || !bookData.author.trim()) {
      showError('Please fill in all required fields')
      return
    }

    // Check for duplicates before saving
    setCheckingDuplicates(true)
    try {
      const response = await fetch('/api/quotes/check-duplicates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: trimmedContent,
          bookId: selectedBookId,
          bookTitle: bookData.title,
          bookAuthor: bookData.author
        })
      })

      const results = await response.json()

      if (results.hasDuplicates) {
        // Show modal with duplicate options
        setDuplicateResults(results)
        setShowDuplicateModal(true)
        return // Don't save yet - wait for user decision
      }

      // No duplicates found - proceed with save
      await saveQuote()
    } catch (error) {
      console.error('Error checking duplicates:', error)
      // If duplicate check fails, proceed with save anyway
      await saveQuote()
    } finally {
      setCheckingDuplicates(false)
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Please sign in to create quotes
          </h1>
          <Link
            href="/auth/login"
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Sign In
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              {searchParams.get('bookId') && bookData.title 
                ? `Add Quote from "${bookData.title}"`
                : 'Add New Quote'
              }
            </h1>
            <p className="text-gray-700 dark:text-gray-300">
              {searchParams.get('bookId') && bookData.title
                ? `Add a new quote from "${bookData.title}" by ${bookData.author}`
                : 'Save your favorite quotes from books to your personal collection'
              }
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Book Information */}
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-2">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Book Information
                  </h2>
                  {searchParams.get('bookId') && bookData.title && (
                    <span className="px-2 py-1 bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-300 text-xs rounded-full">
                      Auto-filled
                    </span>
                  )}
                </div>
                
                {/* Manual Entry Toggle - Hide when auto-filled from bookId */}
                {!searchParams.get('bookId') && (
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={manualEntry}
                      onChange={(e) => handleManualEntryToggle(e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">Enter book details manually</span>
                  </label>
                )}
              </div>
              
              {/* Book Search Section - Hide when auto-filled from bookId */}
              {!manualEntry && !searchParams.get('bookId') && (
                <div className="relative mb-4" ref={searchContainerRef}>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Search for Book
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Type book title or author (min 3 characters)..."
                    value={bookSearchQuery}
                    onChange={(e) => setBookSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setShowSuggestions(false)
                      }
                    }}
                    onFocus={() => {
                      // Reset lastSearchQuery to trigger search when user focuses with existing text
                      if (bookSearchQuery.trim().length >= 3) {
                        setLastSearchQuery('')
                      }
                      // Show existing suggestions if available
                      if (bookSuggestions.length > 0 && bookSearchQuery.trim().length >= 3) {
                        setShowSuggestions(true)
                      }
                    }}
                    className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-md 
                             bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                             focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  
                  {/* Loading Indicator */}
                  {loading && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 z-20">
                      <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-blue-500"></div>
                    </div>
                  )}
                  
                  {/* Search Icon when not loading */}
                  {!loading && bookSearchQuery.length === 0 && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </div>
                  )}
                  
                  {/* Character count indicator */}
                  {!loading && bookSearchQuery.length > 0 && bookSearchQuery.length < 3 && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      <span className="text-xs text-gray-400 bg-gray-100 dark:bg-gray-700 px-1 rounded">
                        {bookSearchQuery.length}/3
                      </span>
                    </div>
                  )}
                </div>
                
                {/* Search Error Message */}
                {searchError && !loading && (
                  <div className="mt-2 p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
                    <div className="flex items-center">
                      <svg className="w-4 h-4 text-red-600 dark:text-red-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                      <span className="text-sm text-red-700 dark:text-red-300">
                        {searchError}
                      </span>
                    </div>
                  </div>
                )}

                {/* API Error Warning */}
                {apiError && !searchError && (
                  <div className="mt-2 p-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-md">
                    <div className="flex items-center">
                      <svg className="w-4 h-4 text-yellow-600 dark:text-yellow-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      <span className="text-sm text-yellow-700 dark:text-yellow-300">
                        Book search is using limited results. You can still enter book details manually below.
                      </span>
                    </div>
                  </div>
                )}

                {/* Book Suggestions */}
                {showSuggestions && bookSuggestions.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg max-h-60 overflow-y-auto">
                    <div className="px-3 py-2 text-xs text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-600">
                      {bookSuggestions.length} result{bookSuggestions.length !== 1 ? 's' : ''} found
                    </div>
                    {bookSuggestions.map((suggestion, index) => {
                      const getSourceBadge = (source) => {
                        switch(source) {
                          case 'user_collection':
                            return { text: 'Your Collection', color: 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-300' }
                          case 'explore_collection':
                            return { text: 'Explore', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300' }
                          case 'google_books':
                            return { text: 'Google Books', color: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300' }
                          default:
                            return null
                        }
                      }
                      
                      const sourceBadge = getSourceBadge(suggestion.book.source)
                      
                      return (
                        <div
                          key={index}
                          onClick={() => selectBook(suggestion)}
                          className="p-3 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer border-b border-gray-100 dark:border-gray-600 last:border-b-0"
                        >
                          <div className="flex items-center space-x-3">
                            {suggestion.book.thumbnailUrl ? (
                              <Image
                                src={suggestion.book.thumbnailUrl}
                                alt={suggestion.book.title}
                                width={40}
                                height={60}
                                className="rounded"
                                style={{ height: "auto" }}
                                onError={(e) => {
                                  e.target.style.display = 'none'
                                }}
                              />
                            ) : (
                              <div className="w-[40px] h-[60px] bg-gray-100 dark:bg-gray-700 rounded flex items-center justify-center">
                                <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                              </div>
                            )}
                            <div className="flex-1">
                              <div className="flex items-center space-x-2">
                                <p className="font-medium text-gray-900 dark:text-white">
                                  {suggestion.book.title}
                                </p>
                                {sourceBadge && (
                                  <span className={`px-2 py-0.5 text-xs rounded-full ${sourceBadge.color}`}>
                                    {sourceBadge.text}
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-gray-700 dark:text-gray-300">
                                by {suggestion.book.author}
                              </p>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
                
                {/* No Results Message */}
                {showSuggestions && bookSuggestions.length === 0 && !loading && bookSearchQuery.length >= 5 && (
                  <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg">
                    <div className="px-3 py-4 text-center text-gray-700 dark:text-gray-300">
                      <svg className="w-8 h-8 mx-auto mb-2 text-gray-300 dark:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                      <p className="text-sm">No books found for &ldquo;{bookSearchQuery}&rdquo;</p>
                      <p className="text-xs mt-1">Try a different search term or add the book manually below</p>
                    </div>
                  </div>
                )}
                </div>
              )}

              {/* Manual Entry Section - Hide when auto-filled from bookId */}
              {manualEntry && !searchParams.get('bookId') && (
                <div className="space-y-6">
                  {/* Book Cover Upload */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Book Cover (Optional - minimum 200x300px)
                    </label>
                    <div className="flex items-start space-x-4">
                      {/* Cover Preview */}
                      <div className="flex-shrink-0">
                        {uploadedCover ? (
                          <div className="relative">
                            <Image
                              src={uploadedCover}
                              alt="Book Cover"
                              width={120}
                              height={180}
                              className="rounded-lg shadow-sm object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setUploadedCover(null)
                                setBookData(prev => ({ ...prev, coverUrl: '', thumbnailUrl: '' }))
                              }}
                              className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600"
                            >
                              ×
                            </button>
                          </div>
                        ) : (
                          <DefaultBookCover 
                            title={bookData.title} 
                            author={bookData.author} 
                            width={120} 
                            height={180} 
                          />
                        )}
                      </div>
                      
                      {/* Upload Button */}
                      <div className="flex-1">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleCoverUpload}
                          className="hidden"
                          id="cover-upload"
                          disabled={uploadingCover}
                        />
                        <label
                          htmlFor="cover-upload"
                          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 cursor-pointer transition-colors"
                        >
                          {uploadingCover ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white mr-2"></div>
                              Uploading...
                            </>
                          ) : (
                            <>
                              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                              </svg>
                              {uploadedCover ? 'Change Cover' : 'Upload Cover'}
                            </>
                          )}
                        </label>
                        <p className="text-xs text-gray-700 dark:text-gray-300 mt-1">
                          JPG, PNG up to 5MB. Min: 200×300px
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  {/* Manual Book Fields */}
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Book Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={bookData.title}
                        onChange={(e) => setBookData({ ...bookData, title: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                                 bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                                 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Author *
                      </label>
                      <input
                        type="text"
                        required
                        value={bookData.author}
                        onChange={(e) => setBookData({ ...bookData, author: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                                 bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                                 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Read-only fields for search mode - Hide when auto-filled from bookId */}
              {!manualEntry && !searchParams.get('bookId') && (
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Book Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={bookData.title}
                      readOnly
                      placeholder="Search and select a book above"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                               bg-gray-50 dark:bg-gray-600 text-gray-700 dark:text-gray-300
                               cursor-not-allowed"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Author *
                    </label>
                    <input
                      type="text"
                      required
                      value={bookData.author}
                      readOnly
                      placeholder="Search and select a book above"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                               bg-gray-50 dark:bg-gray-600 text-gray-700 dark:text-gray-300
                               cursor-not-allowed"
                    />
                  </div>
                </div>
              )}

              {/* Book Preview - Show when book data is available */}
              {bookData.title && bookData.author && (
                <div className="mt-4 flex items-center space-x-4">
                  {bookData.thumbnailUrl || bookData.coverUrl ? (
                    <Image
                      src={bookData.thumbnailUrl || bookData.coverUrl}
                      alt={bookData.title}
                      width={60}
                      height={90}
                      className="rounded shadow-sm object-cover"
                      onError={(e) => {
                        e.target.style.display = 'none'
                      }}
                    />
                  ) : (
                    <DefaultBookCover 
                      title={bookData.title} 
                      author={bookData.author} 
                      width={60} 
                      height={90} 
                    />
                  )}
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {bookData.title}
                    </p>
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      by {bookData.author}
                    </p>
                    {searchParams.get('bookId') && (
                      <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                        ✓ From your collection
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Quote Content */}
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Quote Details
              </h2>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Quote Content *
                </label>
                <textarea
                  required
                  rows={4}
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Enter the quote text here..."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                           bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                           focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                
                {/* Character Count */}
                <div className="flex justify-between text-xs text-gray-700 dark:text-gray-300 mt-1">
                  <span>Characters: {trimQuoteContent(formData.content).length}</span>
                  {formData.content && formData.content !== trimQuoteContent(formData.content) && (
                    <span className="text-blue-600 dark:text-blue-400">Will be trimmed</span>
                  )}
                </div>
                
                {/* Quote Preview/Trimming Info */}
                {formData.content && formData.content !== trimQuoteContent(formData.content) && (
                  <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md">
                    <div className="text-sm text-blue-700 dark:text-blue-300">
                      <strong>Preview after trimming:</strong>
                    </div>
                    <div className="text-sm text-blue-600 dark:text-blue-400 mt-1 italic">
                      &ldquo;{trimQuoteContent(formData.content)}&rdquo;
                    </div>
                  </div>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Page Number (Optional)
                  </label>
                  <input
                    type="number"
                    value={formData.pageNumber}
                    onChange={(e) => setFormData({ ...formData, pageNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                             bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                             focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="isPublic"
                    checked={formData.isPublic}
                    onChange={(e) => setFormData({ ...formData, isPublic: e.target.checked })}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="isPublic" className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                    Make this quote public
                  </label>
                </div>
              </div>
            </div>

            {/* Submit Buttons */}
            <div className="flex space-x-4">
              <button
                type="submit"
                disabled={saving || checkingDuplicates}
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700
                         disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
              >
                {checkingDuplicates ? 'Checking...' : saving ? 'Saving...' : 'Save Quote'}
              </button>

              <Link
                href="/quotes"
                className="px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300
                         rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors font-medium text-center"
              >
                Cancel
              </Link>
            </div>
          </form>
        </div>
      </div>

      {/* Duplicate Check Modal */}
      <DuplicateCheckModal
        isOpen={showDuplicateModal}
        results={duplicateResults}
        onSaveExisting={handleSaveExisting}
        onAddAnyway={handleAddAnyway}
        onClose={() => setShowDuplicateModal(false)}
        isSaving={saving}
      />

      {/* Similar Book Modal */}
      <SimilarBookModal
        isOpen={showSimilarBookModal}
        similarBooks={similarBooks}
        newBookData={bookData}
        onSelectBook={handleSelectSimilarBook}
        onCreateNew={handleCreateNewBook}
        onClose={() => {
          setShowSimilarBookModal(false)
          setPendingQuoteContent(null)
        }}
        isSaving={saving}
      />
    </div>
  )
}