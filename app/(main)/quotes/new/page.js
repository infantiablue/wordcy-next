'use client'

import { Suspense, useState, useEffect, useRef } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useToast } from '@/hooks/useToast'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { DuplicateCheckModal } from '@/components/duplicate-check-modal'
import { SimilarBookModal } from '@/components/similar-book-modal'
import { BookSearchAutocomplete } from '@/components/book-search-autocomplete'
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

// Default book cover component - moved outside for performance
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

function NewQuotePageContent() {
  const { user, supabase } = useAuth()
  const { showSuccess, showError } = useToast()
  const router = useRouter()
  const searchParams = useSearchParams()
  const autoFillShownRef = useRef(false)
  const [formData, setFormData] = useState({
    content: '',
    pageNumber: '',
    isPublic: true
  })
  const [bookData, setBookData] = useState(INITIAL_BOOK_DATA)
  const [bookSearchQuery, setBookSearchQuery] = useState('')
  const [saving, setSaving] = useState(false)
  const [manualEntry, setManualEntry] = useState(false)
  const [uploadedCover, setUploadedCover] = useState(null)
  const [uploadingCover, setUploadingCover] = useState(false)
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
            devError('Error fetching book:', error)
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

            // Show success message only once
            showSuccess(`Book "${book.title}" selected automatically`)
            autoFillShownRef.current = true
          }
        } catch (err) {
          devError('Error fetching book data:', err)
          showError('Failed to load book information')
        }
      }

      fetchBookData(bookId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, user, supabase])

  // Handle book selection from autocomplete
  const handleBookSelect = (suggestion) => {
    const book = suggestion.book
    setBookData({
      title: book.title,
      author: book.author,
      coverUrl: book.coverUrl || '',
      thumbnailUrl: book.thumbnailUrl || '',
      googleBooksId: book.googleBooksId || '',
      isbn: book.isbn || '',
      isbn13: book.isbn13 || book.isbn || '',
      publicationYear: book.publicationYear || '',
      pageCount: book.pageCount || '',
      publisher: book.publisher || ''
    })
    // Set book ID if available (from user collection or explore)
    setSelectedBookId(book.id || null)
    setBookSearchQuery(suggestion.label)
  }

  const handleManualBookEntry = () => {
    setBookData(INITIAL_BOOK_DATA)
    setBookSearchQuery('')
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
        setUploadedCover(null)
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
            devError('Error uploading cover:', uploadError)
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
        devError('Error uploading cover:', error)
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
      devError('Error saving existing quote:', error)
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
      devError('Error checking duplicates:', error)
      // If duplicate check fails, proceed with save anyway
      await saveQuote()
    } finally {
      setCheckingDuplicates(false)
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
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
    <div className="min-h-screen">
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
                <div className="mb-4">
                  <BookSearchAutocomplete
                    value={bookSearchQuery}
                    onChange={setBookSearchQuery}
                    onSelect={handleBookSelect}
                    userId={user?.id}
                  />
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

export default function NewQuotePage() {
  return (
    <Suspense fallback={null}>
      <NewQuotePageContent />
    </Suspense>
  )
}
