'use client'

import { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/components/auth-provider'
import Link from 'next/link'
import Image from 'next/image'

const GOOGLE_FONTS = [
  { name: 'Inter', value: 'Inter' },
  { name: 'Roboto', value: 'Roboto' },
  { name: 'Open Sans', value: 'Open Sans' },
  { name: 'Lato', value: 'Lato' },
  { name: 'Montserrat', value: 'Montserrat' },
  { name: 'Source Sans Pro', value: 'Source Sans Pro' },
  { name: 'Nunito', value: 'Nunito' },
  { name: 'Raleway', value: 'Raleway' },
  { name: 'Ubuntu', value: 'Ubuntu' },
  { name: 'Merriweather', value: 'Merriweather' },
  { name: 'Playfair Display', value: 'Playfair Display' },
  { name: 'Lora', value: 'Lora' },
  { name: 'Crimson Text', value: 'Crimson Text' },
  { name: 'Libre Baskerville', value: 'Libre Baskerville' }
]

export default function ProfilePage() {
  const { user, supabase, refreshProfile } = useAuth()
  const fileInputRef = useRef(null)
  
  const [profile, setProfile] = useState(null)
  const [stats, setStats] = useState({ books: 0, quotes: 0, publicQuotes: 0 })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })
  
  const [formData, setFormData] = useState({
    username: '',
    displayFont: 'Inter',
    quotesPerPage: 10,
    quoteFontSize: 'medium'
  })

  useEffect(() => {
    if (user && supabase) {
      fetchProfile()
      fetchStats()
    }
  }, [user, supabase])

  const showMessage = (type, text) => {
    setMessage({ type, text })
    setTimeout(() => setMessage({ type: '', text: '' }), 5000) // Auto-hide after 5 seconds
  }

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching profile:', error)
        return
      }

      if (data) {
        setProfile(data)
        setFormData({
          username: data.username || '',
          displayFont: data.display_font || 'Inter',
          quotesPerPage: data.quotes_per_page || 10,
          quoteFontSize: data.quote_font_size || 'medium'
        })
      }
    } catch (error) {
      console.error('Error fetching profile:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      // First get the book IDs from user's quotes
      const { data: userQuotes, error: quotesError } = await supabase
        .from('quotes')
        .select('book_id, is_public')
        .eq('user_id', user.id)

      if (quotesError) {
        console.error('Error fetching quotes:', quotesError)
        return
      }

      // Calculate stats from quotes data
      const uniqueBookIds = [...new Set(userQuotes.map(quote => quote.book_id))]
      const publicQuotesCount = userQuotes.filter(quote => quote.is_public).length

      setStats({
        books: uniqueBookIds.length,
        quotes: userQuotes.length,
        publicQuotes: publicQuotesCount
      })
    } catch (error) {
      console.error('Error fetching stats:', error)
    }
  }

  const handleAvatarUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      showMessage('error', 'File size must be less than 5MB')
      return
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      showMessage('error', 'Please select an image file')
      return
    }

    setUploadingAvatar(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${user.id}-${Math.random()}.${fileExt}`
      const filePath = `avatars/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file)

      if (uploadError) {
        console.error('Error uploading avatar:', uploadError)
        showMessage('error', 'Failed to upload avatar')
        return
      }

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath)

      // Update profile with new avatar URL
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', user.id)

      if (updateError) {
        console.error('Error updating profile:', updateError)
        showMessage('error', 'Failed to update profile')
        return
      }

      // Update local profile state
      setProfile(prev => ({ ...prev, avatar_url: publicUrl }))
      // Refresh the profile data in the auth context to update navigation
      if (refreshProfile) {
        await refreshProfile()
      }
      showMessage('success', 'Avatar updated successfully!')
    } catch (error) {
      console.error('Error uploading avatar:', error)
      showMessage('error', 'Failed to upload avatar')
    } finally {
      setUploadingAvatar(false)
    }
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    
    // Only validate username if it's being changed or set for the first time
    if (!profile?.username || formData.username !== profile.username) {
      if (!formData.username.trim()) {
        showMessage('error', 'Username is required')
        return
      }

      // Validate username (alphanumeric and underscores only)
      if (!/^[a-zA-Z0-9_]+$/.test(formData.username)) {
        showMessage('error', 'Username can only contain letters, numbers, and underscores')
        return
      }
    }

    setSaving(true)
    try {
      const updateData = {
        display_font: formData.displayFont,
        quotes_per_page: formData.quotesPerPage,
        quote_font_size: formData.quoteFontSize
      }

      // Only include username if it's being changed or set for the first time
      if (!profile?.username || formData.username !== profile.username) {
        updateData.username = formData.username.trim()
      }

      // Try to update existing profile
      const { error } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', user.id)

      if (error) {
        if (error.code === '23505') {
          showMessage('error', 'Username is already taken')
        } else {
          console.error('Error updating profile:', error)
          showMessage('error', `Failed to update profile: ${error.message || 'Unknown error'}`)
        }
        return
      }

      // Update local profile state
      setProfile(prev => ({ ...prev, ...updateData }))
      showMessage('success', 'Profile updated successfully!')
    } catch (error) {
      console.error('Error updating profile:', error)
      showMessage('error', `Failed to update profile: ${error.message || 'Unknown error'}`)
    } finally {
      setSaving(false)
    }
  }

  const getPublicProfileUrl = () => {
    if (!profile?.username) return null
    return `${window.location.origin}/u/${profile.username}`
  }

  const copyPublicUrl = () => {
    const url = getPublicProfileUrl()
    if (url) {
      navigator.clipboard.writeText(url)
      showMessage('success', 'Public profile URL copied to clipboard!')
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Please sign in to view your profile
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
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Profile Settings
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Manage your account settings and public profile
            </p>
          </div>

          {/* Message Display */}
          {message.text && (
            <div className={`mb-6 p-4 rounded-lg border ${
              message.type === 'success' 
                ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-800 dark:text-green-200'
                : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
            }`}>
              <div className="flex items-center">
                {message.type === 'success' ? (
                  <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                )}
                <span className="font-medium">{message.text}</span>
                <button
                  onClick={() => setMessage({ type: '', text: '' })}
                  className="ml-auto text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>
          )}

          <div className="grid gap-8 lg:grid-cols-3">
            {/* Profile Settings */}
            <div className="lg:col-span-2 space-y-6">
              {/* Avatar Section */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Profile Picture
                </h2>
                
                <div className="flex items-center space-x-6">
                  <div className="relative">
                    <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-700">
                      {profile?.avatar_url || user?.user_metadata?.avatar_url ? (
                        <Image
                          src={profile?.avatar_url || user?.user_metadata?.avatar_url}
                          alt="Avatar"
                          width={96}
                          height={96}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400">
                          <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                          </svg>
                        </div>
                      )}
                    </div>
                    {uploadingAvatar && (
                      <div className="absolute inset-0 bg-black bg-opacity-50 rounded-full flex items-center justify-center">
                        <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-white"></div>
                      </div>
                    )}
                  </div>
                  
                  <div>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingAvatar}
                      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {uploadingAvatar ? 'Uploading...' : 'Change Avatar'}
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                      JPG, PNG up to 5MB
                    </p>
                  </div>
                </div>
              </div>

              {/* Profile Information */}
              <form onSubmit={handleSaveProfile} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Profile Information
                </h2>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      value={user.email}
                      disabled
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                               bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-400"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Username {profile?.username && '(can only be changed once)'}
                    </label>
                    <input
                      type="text"
                      value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      disabled={!!profile?.username}
                      placeholder="Enter your username"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                               bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                               disabled:bg-gray-50 disabled:text-gray-500 dark:disabled:bg-gray-600 dark:disabled:text-gray-400
                               focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                    {profile?.username && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        Username can only be set once and cannot be changed
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Display Font for Quotes
                    </label>
                    <select
                      value={formData.displayFont}
                      onChange={(e) => setFormData({ ...formData, displayFont: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                               bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                               focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      {GOOGLE_FONTS.map((font) => (
                        <option key={font.value} value={font.value}>
                          {font.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Quotes Per Page
                    </label>
                    <select
                      value={formData.quotesPerPage}
                      onChange={(e) => setFormData({ ...formData, quotesPerPage: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                               bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                               focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value={10}>10 quotes</option>
                      <option value={20}>20 quotes</option>
                      <option value={30}>30 quotes</option>
                      <option value={50}>50 quotes</option>
                    </select>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      Number of quotes displayed in your "My Quotes" page
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Quote Font Size
                    </label>
                    <select
                      value={formData.quoteFontSize}
                      onChange={(e) => setFormData({ ...formData, quoteFontSize: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                               bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                               focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="medium">Medium</option>
                      <option value="large">Large</option>
                      <option value="extra-large">Extra Large</option>
                    </select>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      Font size for quote text display
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 
                             disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>

              {/* Public Profile Sharing */}
              {profile?.username && (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    Public Profile
                  </h2>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Your Public Profile URL
                      </label>
                      <div className="flex space-x-2">
                        <input
                          type="text"
                          value={getPublicProfileUrl() || ''}
                          readOnly
                          className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                                   bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                        />
                        <button
                          onClick={copyPublicUrl}
                          className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 
                                   rounded-md hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                        >
                          Copy
                        </button>
                      </div>
                    </div>
                    
                    <div className="flex space-x-3">
                      <Link
                        href={`/u/${profile.username}`}
                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                      >
                        View Public Profile
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Stats Sidebar */}
            <div className="space-y-6">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Your Statistics
                </h2>
                
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600 dark:text-gray-400">Books</span>
                    <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                      {stats.books}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600 dark:text-gray-400">Total Quotes</span>
                    <span className="text-2xl font-bold text-green-600 dark:text-green-400">
                      {stats.quotes}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600 dark:text-gray-400">Public Quotes</span>
                    <span className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                      {stats.publicQuotes}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Quick Actions
                </h2>
                
                <div className="space-y-2">
                  <Link
                    href="/quotes/new"
                    className="block w-full px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 
                             rounded-md hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors text-center"
                  >
                    Add New Quote
                  </Link>
                  
                  <Link
                    href="/explore"
                    className="block w-full px-4 py-2 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 
                             rounded-md hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors text-center"
                  >
                    Explore Quotes
                  </Link>
                  
                  <Link
                    href="/quotes"
                    className="block w-full px-4 py-2 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 
                             rounded-md hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors text-center"
                  >
                    View My Quotes
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}