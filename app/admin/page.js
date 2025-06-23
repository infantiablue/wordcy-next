'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const ADMIN_EMAIL = 'dangtruong@gmail.com'

export default function AdminPage() {
  const { user, supabase } = useAuth()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('dashboard')
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalQuotes: 0,
    totalBooks: 0,
    publicQuotes: 0,
    recentUsers: [],
    recentQuotes: [],
    recentBooks: [],
    topAuthors: [],
    userActivity: []
  })
  const [books, setBooks] = useState([])
  const [editingBook, setEditingBook] = useState(null)
  const [bookSearchTerm, setBookSearchTerm] = useState('')
  const [uploadingCover, setUploadingCover] = useState(false)
  
  // Crawler state
  const [crawlerForm, setCrawlerForm] = useState({
    bookTitle: '',
    author: '',
    isbn: '',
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
  const [crawlerMessage, setCrawlerMessage] = useState('')
  const [exploreQuotesCount, setExploreQuotesCount] = useState(0)
  const [clearingExplore, setClearingExplore] = useState(false)
  const [fetchingMetadata, setFetchingMetadata] = useState(false)

  useEffect(() => {
    if (!user) {
      router.push('/auth/login')
      return
    }

    if (user.email !== ADMIN_EMAIL) {
      router.push('/dashboard')
      return
    }

    fetchAdminStats()
    if (activeTab === 'books') {
      fetchBooks()
    } else if (activeTab === 'crawler') {
      fetchCrawlingSessions()
      fetchExploreQuotesCount()
    }
  }, [user, router, activeTab])

  const fetchBooks = async () => {
    if (!supabase) return

    try {
      const { data, error } = await supabase
        .from('books')
        .select(`
          *,
          quotes (id)
        `)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error fetching books:', error)
        return
      }

      const booksWithQuoteCount = data.map(book => ({
        ...book,
        quoteCount: book.quotes?.length || 0
      }))

      setBooks(booksWithQuoteCount)
    } catch (error) {
      console.error('Error fetching books:', error)
    }
  }

  const updateBook = async (bookId, updateData, customMessage = null) => {
    if (!supabase) return false

    try {
      const { error, data } = await supabase
        .from('books')
        .update(updateData)
        .eq('id', bookId)
        .select()

      if (error) {
        console.error('Error updating book:', error)
        alert(`Failed to update book: ${error.message}`)
        return false
      }
      
      if (customMessage) {
        alert(customMessage)
      } else {
        alert('Book updated successfully!')
      }
      return true
    } catch (error) {
      console.error('Error updating book:', error)
      alert('Failed to update book')
      return false
    }
  }

  const handleCoverUpload = async (file) => {
    if (!file || !supabase) return null

    // Validate file
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file')
      return null
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('File size must be less than 5MB')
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
        alert('Failed to upload cover image')
        return null
      }

      const { data: { publicUrl } } = supabase.storage
        .from('book-covers')
        .getPublicUrl(filePath)

      return publicUrl
    } catch (error) {
      console.error('Error uploading cover:', error)
      alert('Failed to upload cover image')
      return null
    } finally {
      setUploadingCover(false)
    }
  }

  const handleBookEdit = (book) => {
    setEditingBook({
      id: book.id,
      title: book.title,
      author: book.author,
      isbn: book.isbn || '',
      cover_url: book.cover_url || '',
      thumbnail_url: book.thumbnail_url || ''
    })
  }

  const saveBookEdit = async () => {
    if (!editingBook) return

    const success = await updateBook(editingBook.id, {
      title: editingBook.title,
      author: editingBook.author,
      isbn: editingBook.isbn || null,
      cover_url: editingBook.cover_url || null,
      thumbnail_url: editingBook.cover_url || null // Use same URL for both
    })

    if (success) {
      setEditingBook(null)
      // Force refresh the books list to ensure new cover is displayed
      await fetchBooks()
    }
  }

  const filteredBooks = books.filter(book =>
    book.title.toLowerCase().includes(bookSearchTerm.toLowerCase()) ||
    book.author.toLowerCase().includes(bookSearchTerm.toLowerCase()) ||
    (book.isbn && book.isbn.toLowerCase().includes(bookSearchTerm.toLowerCase()))
  )

  const fetchAdminStats = async () => {
    if (!supabase) return

    try {
      // Fetch total users
      const { count: usersCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })

      // Fetch total quotes
      const { count: quotesCount } = await supabase
        .from('quotes')
        .select('*', { count: 'exact', head: true })

      // Fetch total books
      const { count: booksCount } = await supabase
        .from('books')
        .select('*', { count: 'exact', head: true })

      // Fetch public quotes count
      const { count: publicQuotesCount } = await supabase
        .from('quotes')
        .select('*', { count: 'exact', head: true })
        .eq('is_public', true)

      // Fetch recent users (last 10)
      const { data: recentUsers } = await supabase
        .from('profiles')
        .select('id, username, avatar_url, created_at')
        .order('created_at', { ascending: false })
        .limit(10)

      // Fetch recent quotes with book and user info
      const { data: recentQuotes } = await supabase
        .from('quotes')
        .select(`
          id,
          content,
          created_at,
          is_public,
          books (title, author),
          profiles (username)
        `)
        .order('created_at', { ascending: false })
        .limit(10)

      // Fetch recent books
      const { data: recentBooks } = await supabase
        .from('books')
        .select('id, title, author, thumbnail_url, created_at')
        .order('created_at', { ascending: false })
        .limit(10)

      // Fetch top authors by quote count
      const { data: authorStats } = await supabase
        .from('books')
        .select(`
          author,
          quotes (id)
        `)

      // Process top authors
      const authorCounts = {}
      authorStats?.forEach(book => {
        const author = book.author
        const quoteCount = book.quotes?.length || 0
        authorCounts[author] = (authorCounts[author] || 0) + quoteCount
      })

      const topAuthors = Object.entries(authorCounts)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 10)
        .map(([author, count]) => ({ author, count }))

      // Fetch user activity (users with quote counts)
      const { data: userActivity } = await supabase
        .from('profiles')
        .select(`
          id,
          username,
          quotes (id)
        `)
        .limit(20)

      const processedUserActivity = userActivity?.map(user => ({
        ...user,
        quoteCount: user.quotes?.length || 0
      }))
        .sort((a, b) => b.quoteCount - a.quoteCount)
        .slice(0, 10) || []

      setStats({
        totalUsers: usersCount || 0,
        totalQuotes: quotesCount || 0,
        totalBooks: booksCount || 0,
        publicQuotes: publicQuotesCount || 0,
        recentUsers: recentUsers || [],
        recentQuotes: recentQuotes || [],
        recentBooks: recentBooks || [],
        topAuthors: topAuthors || [],
        userActivity: processedUserActivity || []
      })
    } catch (error) {
      console.error('Error fetching admin stats:', error)
    } finally {
      setLoading(false)
    }
  }

  // Crawler functions
  const fetchCrawlingSessions = async () => {
    try {
      const response = await fetch('/api/crawler')
      if (response.ok) {
        const data = await response.json()
        setCrawlingSessions(data.sessions || [])
      }
    } catch (error) {
      console.error('Error fetching crawling sessions:', error)
    }
  }

  const fetchExploreQuotesCount = async () => {
    try {
      const response = await fetch('/api/admin/clear-explore')
      if (response.ok) {
        const data = await response.json()
        setExploreQuotesCount(data.totalQuotes || 0)
      }
    } catch (error) {
      console.error('Error fetching explore quotes count:', error)
    }
  }

  const handleClearExplore = async () => {
    if (!confirm(`Are you sure you want to delete all ${exploreQuotesCount} quotes from the Explore section? This action cannot be undone.`)) {
      return
    }

    setClearingExplore(true)
    try {
      const response = await fetch('/api/admin/clear-explore', {
        method: 'DELETE'
      })

      if (response.ok) {
        const data = await response.json()
        setCrawlerMessage(`✅ Successfully deleted ${data.deletedCount} quotes from Explore section`)
        setExploreQuotesCount(0)
      } else {
        const error = await response.json()
        setCrawlerMessage(`❌ Error: ${error.error}`)
      }
    } catch (error) {
      console.error('Error clearing explore quotes:', error)
      setCrawlerMessage(`❌ Error: Failed to clear explore quotes`)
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
        // Auto-populate the form with scraped data
        setCrawlerForm(prev => ({
          ...prev,
          bookTitle: data.metadata.bookTitle || prev.bookTitle,
          author: data.metadata.author || prev.author,
          isbn: data.metadata.isbn || prev.isbn,
        }))
        
        setCrawlerMessage(`✅ Book found: "${data.metadata.bookTitle}" by ${data.metadata.author}`)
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
            isbn: crawlerForm.isbn,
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

  if (!user || user.email !== ADMIN_EMAIL) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            You don't have permission to access this page.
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
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                  Admin Dashboard
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                  Manage Wordcy application
                </p>
              </div>
              <div className="flex items-center space-x-4">
                <span className="px-3 py-1 bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-full text-sm font-medium">
                  Admin Access
                </span>
                <button
                  onClick={() => {
                    if (activeTab === 'dashboard') {
                      fetchAdminStats()
                    } else if (activeTab === 'books') {
                      fetchBooks()
                    } else if (activeTab === 'crawler') {
                      fetchCrawlingSessions()
                      fetchExploreQuotesCount()
                    }
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Refresh Data
                </button>
              </div>
            </div>

          </div>

          {/* Tab Navigation */}
          <div className="mb-8">
            <div className="border-b border-gray-200 dark:border-gray-700">
              <nav className="-mb-px flex space-x-8">
                <button
                  onClick={() => setActiveTab('dashboard')}
                  className={`py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === 'dashboard'
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                  }`}
                >
                  Dashboard
                </button>
                <button
                  onClick={() => setActiveTab('books')}
                  className={`py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === 'books'
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                  }`}
                >
                  Book Management
                </button>
                <button
                  onClick={() => setActiveTab('crawler')}
                  className={`py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === 'crawler'
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                  }`}
                >
                  Quote Crawler
                </button>
              </nav>
            </div>
          </div>

          {/* Content */}
          {activeTab === 'dashboard' && (
            <>
              {/* Stats Overview */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center">
                <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                  <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalUsers}</p>
                  <p className="text-gray-600 dark:text-gray-400">Total Users</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                  <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalQuotes}</p>
                  <p className="text-gray-600 dark:text-gray-400">Total Quotes</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center">
                <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                  <svg className="w-6 h-6 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalBooks}</p>
                  <p className="text-gray-600 dark:text-gray-400">Total Books</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center">
                <div className="p-2 bg-orange-100 dark:bg-orange-900 rounded-lg">
                  <svg className="w-6 h-6 text-orange-600 dark:text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m9.032 4.026a9.001 9.001 0 10-13.432 0m13.432 0A9.004 9.004 0 0012 21a9.004 9.004 0 00-5.716-2.684" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.publicQuotes}</p>
                  <p className="text-gray-600 dark:text-gray-400">Public Quotes</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-8 mb-8">
            {/* Recent Users */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Recent Users</h2>
              <div className="space-y-3">
                {stats.recentUsers.map((user) => (
                  <div key={user.id} className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                      {user.avatar_url ? (
                        <img src={user.avatar_url} alt="Avatar" className="w-10 h-10 rounded-full object-cover" />
                      ) : (
                        <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 dark:text-white">
                        {user.username || 'No username'}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {new Date(user.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Authors */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Top Authors by Quotes</h2>
              <div className="space-y-3">
                {stats.topAuthors.map((author, index) => (
                  <div key={author.author} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                        {index + 1}
                      </span>
                      <span className="font-medium text-gray-900 dark:text-white">{author.author}</span>
                    </div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">{author.count} quotes</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Recent Quotes */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Recent Quotes</h2>
              <div className="space-y-3">
                {stats.recentQuotes.map((quote) => (
                  <div key={quote.id} className="border-l-4 border-blue-200 dark:border-blue-800 pl-3 py-2">
                    <blockquote className="text-sm text-gray-700 dark:text-gray-300 italic mb-1">
                      "{quote.content.substring(0, 80)}{quote.content.length > 80 ? '...' : ''}"
                    </blockquote>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      by {quote.profiles?.username || 'Anonymous'} • {quote.books?.author}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-500">
                      {new Date(quote.created_at).toLocaleDateString()}
                      {quote.is_public && <span className="ml-2 text-green-600">• Public</span>}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* User Activity */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Most Active Users</h2>
              <div className="space-y-3">
                {stats.userActivity.map((user, index) => (
                  <div key={user.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <span className="w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                        {index + 1}
                      </span>
                      <span className="font-medium text-gray-900 dark:text-white">
                        {user.username || 'No username'}
                      </span>
                    </div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">{user.quoteCount} quotes</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Books */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Recent Books</h2>
              <div className="space-y-3">
                {stats.recentBooks.map((book) => (
                  <div key={book.id} className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="w-12 h-16 bg-gray-200 dark:bg-gray-600 rounded">
                      {book.thumbnail_url ? (
                        <img src={book.thumbnail_url} alt={book.title} className="w-full h-full object-cover rounded" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 dark:text-white text-sm line-clamp-2">
                        {book.title}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-1">
                        {book.author}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-500">
                        {new Date(book.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
            </>
          )}

          {/* Book Management Tab */}
          {activeTab === 'books' && (
            <div className="space-y-6">
              {/* Search Bar */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1">
                    <input
                      type="text"
                      placeholder="Search books by title, author, or ISBN..."
                      value={bookSearchTerm}
                      onChange={(e) => setBookSearchTerm(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 flex items-center">
                    {filteredBooks.length} book{filteredBooks.length !== 1 ? 's' : ''} found
                  </div>
                </div>
              </div>

              {/* Books Grid */}
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredBooks.map((book) => (
                  <div key={book.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                    {/* Book Cover */}
                    <div className="aspect-[3/4] bg-gray-200 dark:bg-gray-700 relative">
                      {book.thumbnail_url || book.cover_url ? (
                        <img
                          key={`${book.id}-${book.cover_url}`}
                          src={book.thumbnail_url || book.cover_url}
                          alt={book.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <svg className="w-8 h-8 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                      )}
                    </div>

                    {/* Book Info */}
                    <div className="p-4">
                      <h3 className="font-semibold text-gray-900 dark:text-white text-sm mb-1 line-clamp-2">
                        {book.title}
                      </h3>
                      <p className="text-gray-600 dark:text-gray-400 text-sm mb-2 line-clamp-1">
                        {book.author}
                      </p>
                      {book.isbn && (
                        <p className="text-gray-500 dark:text-gray-500 text-xs mb-2">
                          ISBN: {book.isbn}
                        </p>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500 dark:text-gray-500">
                          {book.quoteCount} quote{book.quoteCount !== 1 ? 's' : ''}
                        </span>
                        <button
                          onClick={() => handleBookEdit(book)}
                          className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded text-xs hover:bg-blue-200 dark:hover:bg-blue-800 transition-colors"
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {filteredBooks.length === 0 && (
                <div className="text-center py-12">
                  <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                    No books found
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    {bookSearchTerm ? 'Try adjusting your search terms.' : 'No books have been added yet.'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Quote Crawler Tab */}
          {activeTab === 'crawler' && (
            <div className="space-y-6">
              {/* Crawler Form */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
                  Goodreads Quote Crawler
                </h2>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  Semi-automatically crawl quotes from Goodreads books. Fill in the book details and provide a Goodreads link to extract quotes.
                </p>
                
                {crawlerMessage && (
                  <div className={`p-4 rounded-lg mb-6 ${
                    crawlerMessage.startsWith('Error') 
                      ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800' 
                      : 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800'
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

                    {/* ISBN */}
                    <div className="md:col-span-2">
                      <label htmlFor="isbn" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        ISBN
                      </label>
                      <input
                        type="text"
                        id="isbn"
                        value={crawlerForm.isbn}
                        onChange={(e) => handleCrawlerFormChange('isbn', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Enter ISBN (optional)"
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
                          <li>Click "Start Crawling" to extract quotes from the page</li>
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
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Explore Section Management
                </h3>
                <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      Total Quotes in Explore Section
                    </p>
                    <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                      {exploreQuotesCount}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Quotes from crawled_quotes table
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={fetchExploreQuotesCount}
                      disabled={clearingExplore}
                      className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Refresh Count
                    </button>
                    <button
                      onClick={handleClearExplore}
                      disabled={clearingExplore || exploreQuotesCount === 0}
                      className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                    >
                      {clearingExplore ? (
                        <div className="flex items-center space-x-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                          <span>Clearing...</span>
                        </div>
                      ) : (
                        `Clear All ${exploreQuotesCount > 0 ? `(${exploreQuotesCount})` : ''}`
                      )}
                    </button>
                  </div>
                </div>
                {exploreQuotesCount === 0 && (
                  <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 rounded-lg text-sm">
                    ✅ Explore section is empty - no quotes to display
                  </div>
                )}
              </div>

              {/* Crawling Sessions */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Recent Crawling Sessions
                </h3>
                {crawlingSessions.length === 0 ? (
                  <div className="text-gray-600 dark:text-gray-400 text-center py-8">
                    No crawling sessions yet. Start your first crawl above.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {crawlingSessions.map((session) => (
                      <div key={session.id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-3">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              session.status === 'completed' 
                                ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                                : session.status === 'failed'
                                ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                                : session.status === 'running'
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
                                : 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
                            }`}>
                              {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
                            </span>
                            <span className="text-sm font-medium text-gray-900 dark:text-white">
                              {session.category}
                            </span>
                          </div>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {new Date(session.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-4 text-sm">
                          <div>
                            <span className="text-gray-600 dark:text-gray-400">Books:</span>
                            <span className="ml-1 font-medium text-gray-900 dark:text-white">
                              {session.total_books || 0}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600 dark:text-gray-400">Found:</span>
                            <span className="ml-1 font-medium text-gray-900 dark:text-white">
                              {session.total_quotes_found || 0}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600 dark:text-gray-400">Saved:</span>
                            <span className="ml-1 font-medium text-gray-900 dark:text-white">
                              {session.total_quotes_saved || 0}
                            </span>
                          </div>
                        </div>
                        
                        {session.error_message && (
                          <div className="mt-2 text-sm text-red-600 dark:text-red-400">
                            Error: {session.error_message}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Edit Book Modal */}
      {editingBook && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Edit Book
                </h3>
                <button
                  onClick={() => setEditingBook(null)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Title
                  </label>
                  <input
                    type="text"
                    value={editingBook.title}
                    onChange={(e) => setEditingBook({ ...editingBook, title: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Author
                  </label>
                  <input
                    type="text"
                    value={editingBook.author}
                    onChange={(e) => setEditingBook({ ...editingBook, author: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    ISBN
                  </label>
                  <input
                    type="text"
                    value={editingBook.isbn}
                    onChange={(e) => setEditingBook({ ...editingBook, isbn: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter ISBN (optional)"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Cover Image
                  </label>
                  <div className="space-y-3">
                    {/* File Upload */}
                    <div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0]
                          if (file) {
                            const uploadedUrl = await handleCoverUpload(file)
                            if (uploadedUrl) {
                              // Immediately update the book in database with new cover
                              const success = await updateBook(editingBook.id, {
                                cover_url: uploadedUrl,
                                thumbnail_url: uploadedUrl
                              }, 'Book cover updated successfully!')
                              
                              if (success) {
                                // Update the editing state to reflect the change
                                setEditingBook({ 
                                  ...editingBook, 
                                  cover_url: uploadedUrl,
                                  thumbnail_url: uploadedUrl
                                })
                                // Refresh the books list to show the new cover
                                await fetchBooks()
                                // Clear the file input
                                e.target.value = ''
                              }
                            }
                          }
                        }}
                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-900 dark:file:text-blue-300"
                        disabled={uploadingCover}
                      />
                      {uploadingCover && (
                        <p className="text-sm text-blue-600 dark:text-blue-400 mt-1">
                          Uploading and saving new cover...
                        </p>
                      )}
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Note: Uploading a new image will immediately replace the current cover
                      </p>
                    </div>
                    
                    {/* Or URL Input */}
                    <div className="text-center text-gray-500 dark:text-gray-400 text-sm">or</div>
                    <input
                      type="url"
                      value={editingBook.cover_url}
                      onChange={(e) => setEditingBook({ ...editingBook, cover_url: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Or enter cover image URL"
                    />
                  </div>
                </div>

                {editingBook.cover_url && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Preview
                    </label>
                    <div className="w-24 h-32 bg-gray-200 dark:bg-gray-600 rounded">
                      <img
                        key={editingBook.cover_url}
                        src={editingBook.cover_url}
                        alt="Cover preview"
                        className="w-full h-full object-cover rounded"
                        onError={(e) => {
                          e.target.style.display = 'none'
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={saveBookEdit}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Save Changes
                </button>
                <button
                  onClick={() => setEditingBook(null)}
                  className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}