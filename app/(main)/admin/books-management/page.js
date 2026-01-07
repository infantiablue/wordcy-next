'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useToast } from '@/hooks/useToast'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { isAdmin } from '@/lib/admin'
import { isSupabaseImage } from '@/lib/utils'

export default function BooksManagementPage() {
  const { user, supabase } = useAuth()
  const { showSuccess, showError } = useToast()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [books, setBooks] = useState([])
  const [editingBook, setEditingBook] = useState(null)
  const [bookSearchTerm, setBookSearchTerm] = useState('')
  const [uploadingCover, setUploadingCover] = useState(false)
  const [sortBy, setSortBy] = useState('created_at') // 'created_at', 'quotes_asc', 'quotes_desc'
  const [deletingBook, setDeletingBook] = useState(null)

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
    fetchBooks()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, router])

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

      // Try to normalize cover URL field - check multiple possible field names
      const normalizedBooks = booksWithQuoteCount.map(book => ({
        ...book,
        cover_url: book.cover_url || book.book_cover_url || book.thumbnail_url || null
      }))

      setBooks(normalizedBooks)
    } catch (error) {
      console.error('Error fetching books:', error)
    }
  }

  const updateBook = async (bookId, updateData, customMessage = null) => {
    if (!supabase) return false

    try {
      const { error } = await supabase
        .from('books')
        .update(updateData)
        .eq('id', bookId)

      if (error) {
        console.error('Error updating book:', error)
        // Handle specific constraint violations
        if (error.code === '23505') {
          if (error.message.includes('isbn')) {
            showError('This ISBN is already used by another book')
          } else {
            showError('A book with these details already exists')
          }
        } else {
          showError('Failed to update book')
        }
        return false
      }

      await fetchBooks()
      if (customMessage) {
        showSuccess(customMessage)
      }
      return true
    } catch (error) {
      console.error('Error updating book:', error)
      showError('Failed to update book')
      return false
    }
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

  const handleBookEdit = (book) => {
    setEditingBook({
      id: book.id,
      title: book.title,
      author: book.author,
      isbn: book.isbn || '',
      isbn_13: book.isbn_13 || '',
      publication_year: book.publication_year || '',
      page_count: book.page_count || '',
      publisher: book.publisher || '',
      cover_url: book.cover_url || book.book_cover_url || book.thumbnail_url,
      thumbnail_url: book.thumbnail_url
    })
  }

  const handleBookSave = async () => {
    if (!editingBook) return

    // Update columns in the books table (including new metadata fields)
    // Convert empty strings to null to avoid unique constraint issues
    const success = await updateBook(editingBook.id, {
      title: editingBook.title.trim(),
      author: editingBook.author.trim(),
      isbn: editingBook.isbn?.trim() || null,
      isbn_13: editingBook.isbn_13?.trim() || null,
      publication_year: editingBook.publication_year ? parseInt(editingBook.publication_year) : null,
      page_count: editingBook.page_count ? parseInt(editingBook.page_count) : null,
      publisher: editingBook.publisher?.trim() || null,
      cover_url: editingBook.cover_url,
      thumbnail_url: editingBook.thumbnail_url
    }, 'Book updated successfully!')

    if (success) {
      setEditingBook(null)
    }
  }

  const handleDeleteBook = async (bookId) => {
    if (!supabase) {
      showError('Database connection not available')
      return
    }

    try {
      // First, check if the book exists and get its quote count
      const { data: bookCheck, error: checkError } = await supabase
        .from('books')
        .select(`
          *,
          quotes (id)
        `)
        .eq('id', bookId)
        .single()

      if (checkError) {
        showError('Failed to verify book before deletion')
        return
      }

      if (!bookCheck) {
        showError('Book not found')
        return
      }

      const quoteCount = bookCheck.quotes?.length || 0

      if (quoteCount > 0) {
        showError(`Cannot delete book "${bookCheck.title}" - it has ${quoteCount} associated quotes`)
        setDeletingBook(null)
        return
      }

      // Use API endpoint for admin delete operation to bypass RLS
      const response = await fetch('/api/admin/delete-book', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bookId: bookId,
          adminEmail: user.email
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        showError(`Failed to delete book: ${result.error || 'Unknown error'}`)
        return
      }

      // Close the modal first
      setDeletingBook(null)

      // Refresh the books list
      await fetchBooks()

      showSuccess(`Book "${bookCheck.title}" deleted successfully!`)
    } catch (error) {
      showError(`Failed to delete book: ${error.message}`)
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

  const filteredBooks = books
    .filter(book =>
      book.title.toLowerCase().includes(bookSearchTerm.toLowerCase()) ||
      book.author.toLowerCase().includes(bookSearchTerm.toLowerCase())
    )
    .sort((a, b) => {
      switch (sortBy) {
        case 'quotes_asc':
          return a.quoteCount - b.quoteCount
        case 'quotes_desc':
          return b.quoteCount - a.quoteCount
        case 'created_at':
        default:
          return new Date(b.created_at) - new Date(a.created_at)
      }
    })

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Books Management</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">Manage books in the library</p>
            </div>
            <div className="flex space-x-4">
              <Link
                href="/admin"
                className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
              >
                ← Back to Admin
              </Link>
              <Link
                href="/admin/crawler"
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                Quote Crawler
              </Link>
            </div>
          </div>

          {/* Book Management Section */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  Book Library ({books.length} books)
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Manage book information, covers, and metadata
                </p>
              </div>
              <div className="flex space-x-4">
                <div className="w-48">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="created_at">Sort by Date Added</option>
                    <option value="quotes_desc">Most Quotes First</option>
                    <option value="quotes_asc">Fewest Quotes First</option>
                  </select>
                </div>
                <div className="w-64">
                  <input
                    type="text"
                    placeholder="Search books..."
                    value={bookSearchTerm}
                    onChange={(e) => setBookSearchTerm(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-3 px-2 font-medium text-gray-900 dark:text-white">Cover</th>
                    <th className="text-left py-3 px-2 font-medium text-gray-900 dark:text-white">Title</th>
                    <th className="text-left py-3 px-2 font-medium text-gray-900 dark:text-white">Author</th>
                    <th className="text-center py-3 px-2 font-medium text-gray-900 dark:text-white whitespace-nowrap">ISBN-13</th>
                    <th className="text-center py-3 px-2 font-medium text-gray-900 dark:text-white whitespace-nowrap">ISBN-10</th>
                    <th className="text-center py-3 px-2 font-medium text-gray-900 dark:text-white whitespace-nowrap">ASIN</th>
                    <th className="text-left py-3 px-2 font-medium text-gray-900 dark:text-white">Quotes</th>
                    <th className="text-left py-3 px-2 font-medium text-gray-900 dark:text-white">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBooks.map((book) => (
                    <tr key={book.id} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <td className="py-3 px-2">
                        {book.cover_url ? (
                          isSupabaseImage(book.cover_url) ? (
                            <div className="relative w-12 h-16">
                              <Image 
                                src={book.cover_url} 
                                alt={book.title}
                                fill
                                className="object-cover rounded shadow-sm"
                                sizes="48px"
                              />
                            </div>
                          ) : (
                            <img 
                              src={book.cover_url} 
                              alt={book.title}
                              className="w-12 h-16 object-cover rounded shadow-sm"
                              onError={(e) => {
                                console.error('External image load error for:', book.cover_url)
                                e.target.style.display = 'none'
                                e.target.nextSibling.style.display = 'flex'
                              }}
                            />
                          )
                        ) : (
                          <div className="w-12 h-16 bg-gray-200 dark:bg-gray-600 rounded flex items-center justify-center">
                            <span className="text-xs text-gray-500 dark:text-gray-400">No Cover</span>
                          </div>
                        )}
                        <div className="w-12 h-16 bg-red-100 dark:bg-red-900 rounded flex items-center justify-center" style={{display: 'none'}}>
                          <span className="text-xs text-red-500 dark:text-red-400">Error</span>
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <div className="font-medium text-gray-900 dark:text-white">{book.title}</div>
                        {book.publication_year && (
                          <div className="text-sm text-gray-500 dark:text-gray-400">{book.publication_year}</div>
                        )}
                      </td>
                      <td className="py-3 px-2 text-gray-900 dark:text-white">{book.author}</td>
                      <td className="py-3 px-2 text-center">
                        {book.isbn_13 ? (
                          <span className="text-green-600 dark:text-green-400" title={book.isbn_13}>✓</span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-2 text-center">
                        {book.isbn ? (
                          <span className="text-green-600 dark:text-green-400" title={book.isbn}>✓</span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-2 text-center">
                        {book.asin ? (
                          <span className="text-green-600 dark:text-green-400" title={book.asin}>✓</span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-2">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          book.quoteCount === 0 
                            ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' 
                            : book.quoteCount >= 10 
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                            : 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                        }`}>
                          {book.quoteCount} quote{book.quoteCount !== 1 ? 's' : ''}
                        </span>
                      </td>
                      <td className="py-3 px-2">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleBookEdit(book)}
                            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200 text-sm font-medium"
                          >
                            Edit
                          </button>
                          {book.quoteCount === 0 && (
                            <button
                              onClick={() => setDeletingBook(book)}
                              className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-200 text-sm font-medium"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredBooks.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-gray-500 dark:text-gray-400">
                    {bookSearchTerm ? 'No books found matching your search.' : 'No books found.'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Edit Book Modal */}
          {editingBook && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    Edit Book
                  </h3>
                  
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

                    {/* ISBN Fields */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          ISBN-13
                        </label>
                        <input
                          type="text"
                          value={editingBook.isbn_13 || ''}
                          onChange={(e) => setEditingBook({ ...editingBook, isbn_13: e.target.value })}
                          placeholder="978-..."
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          ISBN-10
                        </label>
                        <input
                          type="text"
                          value={editingBook.isbn || ''}
                          onChange={(e) => setEditingBook({ ...editingBook, isbn: e.target.value })}
                          placeholder="Optional"
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    {/* Publication Details */}
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Publication Year
                        </label>
                        <input
                          type="number"
                          value={editingBook.publication_year || ''}
                          onChange={(e) => setEditingBook({ ...editingBook, publication_year: e.target.value })}
                          placeholder="2024"
                          min="1000"
                          max="2100"
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Page Count
                        </label>
                        <input
                          type="number"
                          value={editingBook.page_count || ''}
                          onChange={(e) => setEditingBook({ ...editingBook, page_count: e.target.value })}
                          placeholder="Optional"
                          min="1"
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Publisher
                        </label>
                        <input
                          type="text"
                          value={editingBook.publisher || ''}
                          onChange={(e) => setEditingBook({ ...editingBook, publisher: e.target.value })}
                          placeholder="Optional"
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Book Cover
                      </label>
                      {editingBook.cover_url && (
                        <div className="mb-3">
                          {isSupabaseImage(editingBook.cover_url) ? (
                            <div className="relative w-24 h-32">
                              <Image 
                                src={editingBook.cover_url} 
                                alt="Current cover"
                                fill
                                className="object-cover rounded shadow-sm"
                                sizes="96px"
                              />
                            </div>
                          ) : (
                            <img 
                              src={editingBook.cover_url} 
                              alt="Current cover"
                              className="w-24 h-32 object-cover rounded shadow-sm"
                            />
                          )}
                        </div>
                      )}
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
                        disabled={uploadingCover}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                      {uploadingCover && (
                        <p className="text-sm text-blue-600 dark:text-blue-400 mt-1">
                          Uploading cover image...
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end space-x-3 mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                    <button
                      onClick={() => setEditingBook(null)}
                      className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleBookSave}
                      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                    >
                      Save Changes
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Delete Book Confirmation Modal */}
          {deletingBook && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full">
                <div className="p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    Delete Book
                  </h3>
                  
                  <div className="mb-6">
                    <p className="text-gray-600 dark:text-gray-400 mb-4">
                      Are you sure you want to delete this book? This action cannot be undone.
                    </p>
                    
                    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                      <div className="flex items-center space-x-3">
                        {deletingBook.cover_url ? (
                          isSupabaseImage(deletingBook.cover_url) ? (
                            <div className="relative w-12 h-16">
                              <Image 
                                src={deletingBook.cover_url} 
                                alt={deletingBook.title}
                                fill
                                className="object-cover rounded shadow-sm"
                                sizes="48px"
                              />
                            </div>
                          ) : (
                            <img 
                              src={deletingBook.cover_url} 
                              alt={deletingBook.title}
                              className="w-12 h-16 object-cover rounded shadow-sm"
                            />
                          )
                        ) : (
                          <div className="w-12 h-16 bg-gray-200 dark:bg-gray-600 rounded flex items-center justify-center">
                            <span className="text-xs text-gray-500 dark:text-gray-400">No Cover</span>
                          </div>
                        )}
                        <div>
                          <div className="font-medium text-gray-900 dark:text-white">{deletingBook.title}</div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">by {deletingBook.author}</div>
                          <div className="text-xs text-green-600 dark:text-green-400 mt-1">
                            {deletingBook.quoteCount} quotes (safe to delete)
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end space-x-3">
                    <button
                      onClick={() => setDeletingBook(null)}
                      className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleDeleteBook(deletingBook.id)}
                      className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                    >
                      Delete Book
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}