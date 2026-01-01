'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useToast } from '@/hooks/useToast'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { isAdmin } from '@/lib/admin'

export default function CrawlerPage() {
  const { user, supabase } = useAuth()
  const { showSuccess, showError } = useToast()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  
  // Crawler state
  const [crawlerForm, setCrawlerForm] = useState({
    bookTitle: '',
    author: '',
    isbn: '',
    isbn13: '',
    publicationYear: '',
    pageCount: '',
    publisher: '',
    goodreadsLink: '',
    coverImage: null,
    options: {
      overrideData: true,
      downloadCover: true,
      includePageNumbers: false
    }
  })
  const [crawlerLoading, setCrawlerLoading] = useState(false)
  const [crawlingSessions, setCrawlingSessions] = useState([])
  const [sessionsLimit, setSessionsLimit] = useState(10)
  const [crawlerMessage, setCrawlerMessage] = useState('')
  const [exploreQuotesCount, setExploreQuotesCount] = useState(0)
  const [clearingExplore, setClearingExplore] = useState(false)
  const [fetchingMetadata, setFetchingMetadata] = useState(false)
  const [uploadingCover, setUploadingCover] = useState(false)

  useEffect(() => {
    if (!user) {
      router.push('/auth/login')
      return
    }

    if (!isAdmin(user.email)) {
      router.push('/dashboard')
      return
    }

    setLoading(false)
    fetchCrawlingSessions()
    fetchExploreQuotesCount()
  }, [user, router])

  const fetchCrawlingSessions = async (limit = sessionsLimit) => {
    try {
      const response = await fetch(`/api/crawler?limit=${limit}`)
      if (response.ok) {
        const data = await response.json()
        setCrawlingSessions(data.sessions || [])
      }
    } catch (error) {
      console.error('Error fetching crawling sessions:', error)
    }
  }

  // Handle sessions limit change
  const handleSessionsLimitChange = (newLimit) => {
    setSessionsLimit(newLimit)
    fetchCrawlingSessions(newLimit)
  }

  // Format date to GMT+7 timezone
  const formatDateGMT7 = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleString('en-GB', {
      timeZone: 'Asia/Bangkok',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    })
  }

  const fetchExploreQuotesCount = async () => {
    try {
      const response = await fetch('/api/crawled-quotes?demo=true&limit=1')
      if (response.ok) {
        const data = await response.json()
        setExploreQuotesCount(data.totalCount || 0)
      }
    } catch (error) {
      console.error('Error fetching explore quotes count:', error)
    }
  }

  const clearExploreSection = async () => {
    if (!confirm('Are you sure you want to clear all quotes from the Explore section? This action cannot be undone.')) {
      return
    }

    setClearingExplore(true)
    try {
      const response = await fetch('/api/admin/clear-explore', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (response.ok) {
        const data = await response.json()
        showSuccess(`Successfully cleared ${data.deletedCount} quotes from the Explore section.`)
        await fetchExploreQuotesCount()
      } else {
        const error = await response.json()
        showError(`Failed to clear explore section: ${error.error}`)
      }
    } catch (error) {
      console.error('Error clearing explore section:', error)
      showError('Failed to clear explore section')
    } finally {
      setClearingExplore(false)
    }
  }

  const handleCrawlerFormChange = (field, value) => {
    setCrawlerForm(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleGoodreadsUrlChange = (url) => {
    setCrawlerForm(prev => ({
      ...prev,
      goodreadsLink: url
    }))
    
    // Auto-fetch metadata when URL changes and matches the exact required format
    if (url && /^https:\/\/www\.goodreads\.com\/work\/quotes\/\d+/.test(url)) {
      fetchBookMetadata(url)
    }
  }

  const fetchBookMetadata = async (goodreadsLink) => {
    if (fetchingMetadata) return // Prevent multiple simultaneous requests
    
    setFetchingMetadata(true)
    setCrawlerMessage('Fetching book information from Goodreads...')

    try {
      const response = await fetch('/api/crawler/metadata', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ goodreadsLink }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to fetch book metadata')
      }

      const data = await response.json()
      
      if (data.success && data.metadata) {
        // Auto-populate the form with scraped data (including new ISBN and publication fields)
        setCrawlerForm(prev => ({
          ...prev,
          bookTitle: data.metadata.bookTitle || prev.bookTitle,
          author: data.metadata.author || prev.author,
          isbn: data.metadata.isbn || prev.isbn,
          isbn13: data.metadata.isbn13 || prev.isbn13,
          publicationYear: data.metadata.publicationYear ? String(data.metadata.publicationYear) : prev.publicationYear,
          pageCount: data.metadata.pageCount ? String(data.metadata.pageCount) : prev.pageCount,
          publisher: data.metadata.publisher || prev.publisher,
        }))

        // Build a more informative message with the new data
        let message = `✅ Book found: "${data.metadata.bookTitle}" by ${data.metadata.author}`
        const details = []
        if (data.metadata.isbn13) details.push(`ISBN-13: ${data.metadata.isbn13}`)
        else if (data.metadata.isbn) details.push(`ISBN: ${data.metadata.isbn}`)
        if (data.metadata.publicationYear) details.push(`Published: ${data.metadata.publicationYear}`)
        if (data.metadata.pageCount) details.push(`${data.metadata.pageCount} pages`)
        if (details.length > 0) message += ` (${details.join(', ')})`

        setCrawlerMessage(message)
      } else {
        throw new Error('No metadata found')
      }

    } catch (error) {
      console.error('Metadata fetch error:', error)
      setCrawlerMessage(`⚠️ Could not fetch book info: ${error.message}. Please enter manually.`)
    } finally {
      setFetchingMetadata(false)
    }
  }

  const handleCrawlerOptionChange = (option, checked) => {
    setCrawlerForm(prev => ({
      ...prev,
      options: {
        ...prev.options,
        [option]: checked
      }
    }))
  }

  const handleCoverUpload = async (file) => {
    if (!file || !supabase) return null

    // Validate file
    if (!file.type.startsWith('image/')) {
      showError('Please select an image file')
      return null
    }

    if (file.size > 5 * 1024 * 1024) {
      showError('File size must be less than 5MB')
      return null
    }

    setUploadingCover(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `book-cover-${Date.now()}-${Math.random()}.${fileExt}`
      const filePath = `book-covers/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('book-covers')
        .upload(filePath, file)

      if (uploadError) {
        console.error('Error uploading cover:', uploadError)
        showError('Failed to upload cover image')
        return null
      }

      const { data: { publicUrl } } = supabase.storage
        .from('book-covers')
        .getPublicUrl(filePath)

      return publicUrl
    } catch (error) {
      console.error('Error uploading cover:', error)
      showError('Failed to upload cover image')
      return null
    } finally {
      setUploadingCover(false)
    }
  }

  const handleCrawlerSubmit = async (e) => {
    e.preventDefault()
    setCrawlerLoading(true)
    setCrawlerMessage('')

    try {
      // Step 1: Upload cover image if provided
      let uploadedCoverUrl = null
      if (crawlerForm.coverImage) {
        setCrawlerMessage('Uploading cover image...')
        uploadedCoverUrl = await handleCoverUpload(crawlerForm.coverImage)
        if (!uploadedCoverUrl) {
          throw new Error('Failed to upload cover image')
        }
      }

      // Step 2: Create crawling session
      const response = await fetch('/api/crawler', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bookTitle: crawlerForm.bookTitle,
          author: crawlerForm.author,
          isbn: crawlerForm.isbn,
          goodreadsLink: crawlerForm.goodreadsLink,
          coverImageUrl: uploadedCoverUrl,
          options: crawlerForm.options
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to create crawling session')
      }

      const sessionData = await response.json()
      setCrawlerMessage('Crawling session created successfully!')

      // Step 3: Start the actual scraping
      const scrapeResponse = await fetch('/api/crawler/scrape', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionId: sessionData.sessionId,
          goodreadsLink: crawlerForm.goodreadsLink,
          bookData: {
            bookTitle: crawlerForm.bookTitle,
            author: crawlerForm.author,
            isbn: crawlerForm.isbn13 || crawlerForm.isbn, // Prefer ISBN-13
            isbn13: crawlerForm.isbn13,
            publicationYear: crawlerForm.publicationYear ? parseInt(crawlerForm.publicationYear) : null,
            pageCount: crawlerForm.pageCount ? parseInt(crawlerForm.pageCount) : null,
            publisher: crawlerForm.publisher || null,
            coverImageUrl: uploadedCoverUrl,
            options: crawlerForm.options
          }
        }),
      })

      if (!scrapeResponse.ok) {
        const error = await scrapeResponse.json()
        throw new Error(error.error || 'Failed to scrape quotes')
      }

      const scrapeData = await scrapeResponse.json()
      setCrawlerMessage(
        `Scraping completed! Found ${scrapeData.results.quotesFound} quotes, saved ${scrapeData.results.quotesSaved}.`
      )

      // Reset form
      setCrawlerForm({
        bookTitle: '',
        author: '',
        isbn: '',
        isbn13: '',
        publicationYear: '',
        pageCount: '',
        publisher: '',
        goodreadsLink: '',
        coverImage: null,
        options: {
          overrideData: true,
          downloadCover: true,
          includePageNumbers: false
        }
      })

      // Clear file input
      const fileInput = document.getElementById('coverImage')
      if (fileInput) {
        fileInput.value = ''
      }

      // Refresh sessions
      await fetchCrawlingSessions()

    } catch (error) {
      console.error('Crawler error:', error)
      setCrawlerMessage(`Error: ${error.message}`)
    } finally {
      setCrawlerLoading(false)
    }
  }

  if (!user || !isAdmin(user.email)) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            You don&apos;t have permission to access this page.
          </p>
          <Link
            href="/dashboard"
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Quote Crawler</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">Extract quotes from Goodreads books</p>
            </div>
            <div className="flex space-x-4">
              <Link
                href="/admin"
                className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
              >
                ← Back to Admin
              </Link>
              <Link
                href="/admin/books-management"
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                Books Management
              </Link>
            </div>
          </div>

          {/* Quote Crawler Section */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-8">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Goodreads Quote Crawler
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Extract quotes from Goodreads work/quotes pages and add them to the database
              </p>
            </div>

            {crawlerMessage && (
              <div className={`p-3 rounded-lg mb-4 ${
                crawlerMessage.includes('Error') || crawlerMessage.includes('⚠️') 
                  ? 'bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-200' 
                  : crawlerMessage.includes('✅')
                  ? 'bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-200'
                  : 'bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200'
              }`}>
                {crawlerMessage}
              </div>
            )}

            <form onSubmit={handleCrawlerSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Book Title */}
                <div>
                  <label htmlFor="bookTitle" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Book Title * (Auto-filled from Goodreads)
                  </label>
                  <input
                    type="text"
                    id="bookTitle"
                    required
                    value={crawlerForm.bookTitle}
                    onChange={(e) => handleCrawlerFormChange('bookTitle', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Will be auto-filled from Goodreads URL"
                    disabled={crawlerLoading || fetchingMetadata}
                    readOnly={fetchingMetadata}
                  />
                  {fetchingMetadata && (
                    <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                      🔄 Fetching from Goodreads...
                    </p>
                  )}
                </div>

                {/* Author */}
                <div>
                  <label htmlFor="author" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Author * (Auto-filled from Goodreads)
                  </label>
                  <input
                    type="text"
                    id="author"
                    required
                    value={crawlerForm.author}
                    onChange={(e) => handleCrawlerFormChange('author', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Will be auto-filled from Goodreads URL"
                    disabled={crawlerLoading || fetchingMetadata}
                    readOnly={fetchingMetadata}
                  />
                  {fetchingMetadata && (
                    <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                      🔄 Fetching from Goodreads...
                    </p>
                  )}
                </div>

                {/* ISBN-13 (auto-fetched) */}
                <div>
                  <label htmlFor="isbn13" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    ISBN-13 (Auto-fetched)
                  </label>
                  <input
                    type="text"
                    id="isbn13"
                    value={crawlerForm.isbn13}
                    onChange={(e) => handleCrawlerFormChange('isbn13', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Will be auto-filled from Goodreads"
                    disabled={crawlerLoading}
                  />
                </div>

                {/* ISBN-10 (fallback) */}
                <div>
                  <label htmlFor="isbn" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    ISBN-10
                  </label>
                  <input
                    type="text"
                    id="isbn"
                    value={crawlerForm.isbn}
                    onChange={(e) => handleCrawlerFormChange('isbn', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="ISBN-10 (optional)"
                    disabled={crawlerLoading}
                  />
                </div>

                {/* Publication Year */}
                <div>
                  <label htmlFor="publicationYear" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Publication Year
                  </label>
                  <input
                    type="number"
                    id="publicationYear"
                    value={crawlerForm.publicationYear}
                    onChange={(e) => handleCrawlerFormChange('publicationYear', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="e.g., 2010"
                    min="1000"
                    max="2100"
                    disabled={crawlerLoading}
                  />
                </div>

                {/* Page Count */}
                <div>
                  <label htmlFor="pageCount" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Page Count
                  </label>
                  <input
                    type="number"
                    id="pageCount"
                    value={crawlerForm.pageCount}
                    onChange={(e) => handleCrawlerFormChange('pageCount', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="e.g., 279"
                    min="1"
                    disabled={crawlerLoading}
                  />
                </div>

                {/* Publisher */}
                <div className="md:col-span-2">
                  <label htmlFor="publisher" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Publisher
                  </label>
                  <input
                    type="text"
                    id="publisher"
                    value={crawlerForm.publisher}
                    onChange={(e) => handleCrawlerFormChange('publisher', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Publisher name (optional)"
                    disabled={crawlerLoading}
                  />
                </div>
              </div>

              {/* Cover Image Upload */}
              <div>
                <label htmlFor="coverImage" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Book Cover Image
                </label>
                <input
                  type="file"
                  id="coverImage"
                  accept="image/*"
                  onChange={(e) => handleCrawlerFormChange('coverImage', e.target.files[0])}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={crawlerLoading}
                />
                {crawlerForm.coverImage ? (
                  <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                    Selected: {crawlerForm.coverImage.name} ({Math.round(crawlerForm.coverImage.size / 1024)}KB)
                  </p>
                ) : (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Upload a book cover image (optional). Will be used if Goodreads cover is not available.
                  </p>
                )}
              </div>

              {/* Goodreads Link */}
              <div>
                <label htmlFor="goodreadsLink" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Goodreads Work Quotes URL * (Auto-fetches book info)
                </label>
                <input
                  type="url"
                  id="goodreadsLink"
                  required
                  value={crawlerForm.goodreadsLink}
                  onChange={(e) => handleGoodreadsUrlChange(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:border-blue-500 text-gray-900 dark:text-white ${
                    crawlerForm.goodreadsLink && !/^https:\/\/www\.goodreads\.com\/work\/quotes\/\d+/.test(crawlerForm.goodreadsLink)
                      ? 'border-red-300 dark:border-red-600 bg-red-50 dark:bg-red-900/20 focus:ring-red-500'
                      : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 focus:ring-blue-500'
                  }`}
                  placeholder="https://www.goodreads.com/work/quotes/123456/book-title"
                  disabled={crawlerLoading || fetchingMetadata}
                />
                {crawlerForm.goodreadsLink && !/^https:\/\/www\.goodreads\.com\/work\/quotes\/\d+/.test(crawlerForm.goodreadsLink) ? (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                    ❌ Invalid format. Must start with: https://www.goodreads.com/work/quotes/
                  </p>
                ) : (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    ⚠️ Only work/quotes URLs are accepted. Format: https://www.goodreads.com/work/quotes/[id]/[title]
                  </p>
                )}
              </div>

              {/* Crawler Options */}
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">Crawler Options</h3>
                <div className="space-y-3">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={crawlerForm.options.overrideData}
                      onChange={(e) => handleCrawlerOptionChange('overrideData', e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      disabled={crawlerLoading}
                    />
                    <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                      Override existing data with crawled information
                    </span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={crawlerForm.options.downloadCover}
                      onChange={(e) => handleCrawlerOptionChange('downloadCover', e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      disabled={crawlerLoading}
                    />
                    <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                      Download and save book cover from Goodreads
                    </span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={crawlerForm.options.includePageNumbers}
                      onChange={(e) => handleCrawlerOptionChange('includePageNumbers', e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      disabled={crawlerLoading}
                    />
                    <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                      Include page numbers if available
                    </span>
                  </label>
                </div>
              </div>

              {/* Workflow Status */}
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                <h3 className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-2">Crawling Workflow</h3>
                <div className="flex items-center space-x-4 text-xs">
                  <div className={`flex items-center space-x-1 ${crawlerForm.goodreadsLink ? 'text-green-600 dark:text-green-400' : 'text-gray-400'}`}>
                    <span>{crawlerForm.goodreadsLink ? '✅' : '⭕'}</span>
                    <span>URL Entered</span>
                  </div>
                  <span className="text-gray-300">→</span>
                  <div className={`flex items-center space-x-1 ${(crawlerForm.bookTitle && crawlerForm.author) ? 'text-green-600 dark:text-green-400' : (fetchingMetadata ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400')}`}>
                    <span>{(crawlerForm.bookTitle && crawlerForm.author) ? '✅' : (fetchingMetadata ? '🔄' : '⭕')}</span>
                    <span>Book Info Fetched</span>
                  </div>
                  <span className="text-gray-300">→</span>
                  <div className={`flex items-center space-x-1 ${crawlerLoading ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`}>
                    <span>{crawlerLoading ? '🔄' : '⭕'}</span>
                    <span>Quotes Crawled</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={crawlerLoading || fetchingMetadata || !crawlerForm.bookTitle || !crawlerForm.author}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {crawlerLoading ? (
                    <div className="flex items-center justify-center space-x-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                      <span>Crawling...</span>
                    </div>
                  ) : (
                    'Start Crawling'
                  )}
                </button>
                <button
                  type="button"
                  disabled={crawlerLoading || fetchingMetadata}
                  className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Preview
                </button>
              </div>

              {/* Instructions */}
              <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-3 mt-4">
                <div className="flex items-start space-x-2">
                  <span className="text-amber-600 dark:text-amber-400 text-sm">💡</span>
                  <div className="text-xs text-amber-800 dark:text-amber-200">
                    <p className="font-medium mb-1">How it works:</p>
                    <ol className="list-decimal list-inside space-y-1 text-amber-700 dark:text-amber-300">
                      <li>Paste a Goodreads work/quotes URL: <code className="bg-amber-100 dark:bg-amber-800 px-1 rounded">https://www.goodreads.com/work/quotes/[id]/[title]</code></li>
                      <li>Book title and author will be automatically extracted</li>
                      <li>Optionally upload a book cover image</li>
                      <li>Click &ldquo;Start Crawling&rdquo; to extract quotes from the page</li>
                    </ol>
                    <p className="mt-2 text-amber-600 dark:text-amber-400 font-medium">
                      ⚠️ Only work/quotes URLs are supported. Book/show URLs are not accepted.
                    </p>
                  </div>
                </div>
              </div>
            </form>
          </div>

          {/* Explore Section Management */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  Explore Section Management
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Manage crawled quotes in the public Explore section
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {exploreQuotesCount}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  quotes in Explore
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Clear all crawled quotes from the public Explore section. This will not affect user quotes.
              </p>
              <button
                onClick={clearExploreSection}
                disabled={clearingExplore || exploreQuotesCount === 0}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {clearingExplore ? (
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                    <span>Clearing...</span>
                  </div>
                ) : (
                  'Clear Explore Section'
                )}
              </button>
            </div>
          </div>

          {/* Recent Crawling Sessions */}
          {crawlingSessions.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Recent Crawling Sessions
                </h2>
                <div className="flex items-center space-x-2">
                  <label htmlFor="sessionsLimit" className="text-sm text-gray-600 dark:text-gray-400">
                    Show:
                  </label>
                  <select
                    id="sessionsLimit"
                    value={sessionsLimit}
                    onChange={(e) => handleSessionsLimitChange(Number(e.target.value))}
                    className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left py-2 px-3 font-medium text-gray-900 dark:text-white">Status</th>
                      <th className="text-left py-2 px-3 font-medium text-gray-900 dark:text-white">Category</th>
                      <th className="text-left py-2 px-3 font-medium text-gray-900 dark:text-white">Books</th>
                      <th className="text-left py-2 px-3 font-medium text-gray-900 dark:text-white">Quotes Found</th>
                      <th className="text-left py-2 px-3 font-medium text-gray-900 dark:text-white">Quotes Saved</th>
                      <th className="text-left py-2 px-3 font-medium text-gray-900 dark:text-white">Created (GMT+7)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {crawlingSessions.map((session) => (
                      <tr key={session.id} className="border-b border-gray-100 dark:border-gray-700">
                        <td className="py-2 px-3">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            session.status === 'completed'
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : session.status === 'failed'
                              ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                              : session.status === 'running'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                              : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                          }`}>
                            {session.status}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-gray-900 dark:text-white">{session.category}</td>
                        <td className="py-2 px-3 text-gray-900 dark:text-white">{session.total_books}</td>
                        <td className="py-2 px-3 text-gray-900 dark:text-white">{session.total_quotes_found || 0}</td>
                        <td className="py-2 px-3 text-gray-900 dark:text-white">{session.total_quotes_saved || 0}</td>
                        <td className="py-2 px-3 text-gray-900 dark:text-white">
                          {formatDateGMT7(session.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}