'use client'

import { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useToast } from '@/hooks/useToast'
import { useUserStats } from '@/hooks/useUserStats'
import { devError } from '@/lib/utils'
import { FontSelect } from '@/components/font-select'
import { DISPLAY_FONTS } from '@/lib/constants/fonts'
import { validateUsername } from '@/lib/constants/username'
import { LoadingSpinner } from '@/components/skeletons/loading-spinner'
import { PublicProfileDialog } from '@/components/public-profile-dialog'
import Link from 'next/link'
import Image from 'next/image'

export default function ProfilePage() {
  const { user, supabase, refreshProfile } = useAuth()
  const { showSuccess, showError } = useToast()
  const { stats } = useUserStats(user, supabase)
  const fileInputRef = useRef(null)

  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [showPublicProfileDialog, setShowPublicProfileDialog] = useState(false)
  const [pinnedQuotes, setPinnedQuotes] = useState([])
  const [pinnedQuotesData, setPinnedQuotesData] = useState([])
  
  const [formData, setFormData] = useState({
    username: '',
    displayFont: 'Inter',
    quotesPerPage: 10,
    quoteFontSize: 'medium',
    exploreQuotesCount: 10
  })

  useEffect(() => {
    if (user && supabase) {
      fetchProfile()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, supabase])


  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      if (error && error.code !== 'PGRST116') {
        devError('Error fetching profile:', error)
        return
      }

      if (data) {
        setProfile(data)
        setFormData({
          username: data.username || '',
          displayFont: data.display_font || 'Inter',
          quotesPerPage: data.quotes_per_page || 10,
          quoteFontSize: data.quote_font_size || 'medium',
          exploreQuotesCount: data.explore_quotes_count || 10
        })
        const ids = data.pinned_quotes || []
        setPinnedQuotes(ids)
        if (ids.length) fetchPinnedQuotesData(ids)
      }
    } catch (error) {
      devError('Error fetching profile:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchPinnedQuotesData = async (ids) => {
    if (!ids?.length) {
      setPinnedQuotesData([])
      return
    }
    try {
      const { data } = await supabase
        .from('quotes')
        .select('id, content, books(title, author)')
        .in('id', ids)
        .eq('is_public', true)
      const map = Object.fromEntries((data || []).map(q => [q.id, q]))
      setPinnedQuotesData(ids.map(id => map[id]).filter(Boolean))
    } catch (err) {
      devError('Error fetching pinned quotes data:', err)
    }
  }

  const updatePinnedQuotes = async (newIds) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ pinned_quotes: newIds })
        .eq('id', user.id)
      if (error) throw error
      setPinnedQuotes(newIds)
      fetchPinnedQuotesData(newIds)
    } catch (err) {
      devError('Error updating pinned quotes:', err)
      showError('Failed to update pinned quotes')
    }
  }

  const handleAvatarUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      showError('File size must be less than 5MB')
      return
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      showError('Please select an image file')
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
        devError('Error uploading avatar:', uploadError)
        showError('Failed to upload avatar')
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
        devError('Error updating profile:', updateError)
        showError('Failed to update profile')
        return
      }

      // Update local profile state
      setProfile(prev => ({ ...prev, avatar_url: publicUrl }))
      // Refresh the profile data in the auth context to update navigation
      if (refreshProfile) {
        await refreshProfile()
      }
      showSuccess('Avatar updated successfully!')
    } catch (error) {
      devError('Error uploading avatar:', error)
      showError('Failed to upload avatar')
    } finally {
      setUploadingAvatar(false)
    }
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()

    // Check if username is being changed or set for the first time
    const isUsernameChange = !profile?.username || formData.username !== profile.username
    let usernameValidation = null

    // Validate username once and cache result
    if (isUsernameChange) {
      usernameValidation = validateUsername(formData.username)
      if (!usernameValidation.valid) {
        showError(usernameValidation.error)
        return
      }
    }

    setSaving(true)
    try {
      const updateData = {
        display_font: formData.displayFont,
        quotes_per_page: formData.quotesPerPage,
        quote_font_size: formData.quoteFontSize,
        explore_quotes_count: formData.exploreQuotesCount
      }

      // Use cached validation result for normalized username
      if (isUsernameChange && usernameValidation) {
        updateData.username = usernameValidation.normalized
      }

      // Try to update existing profile
      const { error } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', user.id)

      if (error) {
        if (error.code === '23505') {
          showError('Username is already taken')
        } else {
          devError('Error updating profile:', error)
          showError(`Failed to update profile: ${error.message || 'Unknown error'}`)
        }
        return
      }

      // Check if this was a first-time username setup (before updating local state)
      const isFirstTimeUsername = !profile?.username && updateData.username

      // Update local profile state
      setProfile(prev => ({ ...prev, ...updateData }))
      showSuccess('Profile updated successfully!')

      // Show public profile dialog for first-time username setup
      if (isFirstTimeUsername) {
        setShowPublicProfileDialog(true)
      }
    } catch (error) {
      devError('Error updating profile:', error)
      showError(`Failed to update profile: ${error.message || 'Unknown error'}`)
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
      showSuccess('Public profile URL copied to clipboard!')
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Please sign in to view your profile
          </h1>
          <Link
            href="/auth/login"
            className="inline-block px-6 py-3 bg-amber-700 text-white rounded-lg hover:bg-amber-800 transition-colors"
          >
            Sign In
          </Link>
        </div>
      </div>
    )
  }

  if (loading) {
    return <LoadingSpinner message="Loading your profile..." />
  }

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Profile Settings
            </h1>
            <p className="text-gray-700 dark:text-gray-300">
              Manage your account settings and public profile
            </p>
          </div>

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
                      className="px-4 py-2 bg-amber-700 text-white rounded-md hover:bg-amber-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
                    <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">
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
                               bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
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
                               focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                    />
                    {profile?.username && (
                      <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">
                        Username can only be set once and cannot be changed
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Display Font for Quotes
                    </label>
                    <FontSelect
                      fonts={DISPLAY_FONTS}
                      value={formData.displayFont}
                      onChange={(value) => setFormData({ ...formData, displayFont: value })}
                    />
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
                               focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                    >
                      <option value={10}>10 quotes</option>
                      <option value={20}>20 quotes</option>
                      <option value={30}>30 quotes</option>
                      <option value={50}>50 quotes</option>
                    </select>
                    <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">
                      Number of quotes displayed in your &ldquo;My Quotes&rdquo; page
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
                               focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                    >
                      <option value="medium">Medium</option>
                      <option value="large">Large</option>
                      <option value="extra-large">Extra Large</option>
                    </select>
                    <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">
                      Font size for quote text display
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Explore Random Quotes
                    </label>
                    <select
                      value={formData.exploreQuotesCount}
                      onChange={(e) => setFormData({ ...formData, exploreQuotesCount: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md
                               bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                               focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                    >
                      <option value={10}>10 quotes</option>
                      <option value={20}>20 quotes</option>
                    </select>
                    <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">
                      Number of random quotes shown on the Explore page
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-3 bg-amber-700 text-white rounded-lg hover:bg-amber-800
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
                        className="px-4 py-2 bg-amber-700 text-white rounded-md hover:bg-amber-800 transition-colors"
                      >
                        View Public Profile
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Pinned Quotes Manager */}
            {profile?.username && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                  Pinned Quote
                </h2>
                <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">
                  Appears as a hero on your public profile. Pin from{' '}
                  <a href="/quotes" className="text-amber-700 dark:text-amber-300 hover:underline">My Quotes</a>.
                </p>

                {pinnedQuotesData.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400 italic">
                    No quote pinned yet.
                  </p>
                ) : (
                  <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-gray-700 rounded-lg">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-900 dark:text-white line-clamp-2 italic">
                        &ldquo;{pinnedQuotesData[0].content}&rdquo;
                      </p>
                      <p className="text-xs text-gray-700 dark:text-gray-300 mt-1">
                        {pinnedQuotesData[0].books?.title}{pinnedQuotesData[0].books?.author ? ` · ${pinnedQuotesData[0].books.author}` : ''}
                      </p>
                    </div>
                    <button
                      onClick={() => updatePinnedQuotes([])}
                      className="p-1 rounded text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition-colors cursor-pointer flex-shrink-0"
                      title="Remove pinned quote"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Stats Sidebar */}
            <div className="space-y-6">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Your Statistics
                </h2>
                
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700 dark:text-gray-300">Books</span>
                    <span className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                      {stats.books}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-gray-700 dark:text-gray-300">Total Quotes</span>
                    <span className="text-2xl font-bold text-amber-700 dark:text-amber-300">
                      {stats.quotes}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-gray-700 dark:text-gray-300">Public Quotes</span>
                    <span className="text-2xl font-bold text-amber-700 dark:text-amber-300">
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
                    className="block w-full px-4 py-2 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300
                             rounded-md hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-colors text-center"
                  >
                    Add New Quote
                  </Link>

                  <Link
                    href="/explore"
                    className="block w-full px-4 py-2 bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400
                             rounded-md hover:bg-orange-100 dark:hover:bg-orange-900/30 transition-colors text-center"
                  >
                    Explore Quotes
                  </Link>

                  <Link
                    href="/quotes"
                    className="block w-full px-4 py-2 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300
                             rounded-md hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-colors text-center"
                  >
                    View My Quotes
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Public Profile Dialog - shown after first-time username setup */}
      {showPublicProfileDialog && profile?.username && (
        <PublicProfileDialog
          username={profile.username}
          onClose={() => setShowPublicProfileDialog(false)}
        />
      )}
    </div>
  )
}