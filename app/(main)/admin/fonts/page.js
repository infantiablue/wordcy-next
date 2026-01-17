'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useRouter } from 'next/navigation'
import { useToast } from '@/hooks/useToast'
import { isAdmin } from '@/lib/admin'
import { loadGoogleFont } from '@/lib/constants/fonts'
import Link from 'next/link'

export default function FontManagementPage() {
  const { user } = useAuth()
  const router = useRouter()
  const { showSuccess, showError } = useToast()

  const [fonts, setFonts] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [newFontName, setNewFontName] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)

  const fetchFonts = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/fonts')
      if (response.ok) {
        const data = await response.json()
        setFonts(data.fonts)
      }
    } catch (error) {
      showError('Failed to load fonts')
    } finally {
      setLoading(false)
    }
  }, [showError])

  useEffect(() => {
    if (!user) {
      router.push('/auth/login')
      return
    }

    if (!isAdmin(user.email)) {
      router.push('/dashboard')
      return
    }

    fetchFonts()
  }, [user, router, fetchFonts])

  // Load all fonts for preview using centralized loadGoogleFont
  useEffect(() => {
    fonts.forEach(font => {
      loadGoogleFont(font.value).catch(() => {
        // Font loading failed silently - fallback font will be used
      })
    })
  }, [fonts])

  const handleSave = async () => {
    setSaving(true)
    try {
      const response = await fetch('/api/admin/fonts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fonts })
      })

      if (response.ok) {
        showSuccess('Font configuration saved')
      } else {
        const error = await response.json()
        showError(error.message || 'Failed to save fonts')
      }
    } catch (error) {
      showError('Failed to save fonts')
    } finally {
      setSaving(false)
    }
  }

  const toggleFlag = (index, flag) => {
    const updated = [...fonts]
    updated[index] = { ...updated[index], [flag]: !updated[index][flag] }
    setFonts(updated)
  }

  const moveFont = (index, direction) => {
    const newIndex = index + direction
    if (newIndex < 0 || newIndex >= fonts.length) return

    const updated = [...fonts]
    const temp = updated[index]
    updated[index] = updated[newIndex]
    updated[newIndex] = temp
    setFonts(updated)
  }

  const deleteFont = (index) => {
    if (!confirm(`Delete "${fonts[index].name}"? This cannot be undone.`)) return
    const updated = fonts.filter((_, i) => i !== index)
    setFonts(updated)
  }

  const addFont = () => {
    if (!newFontName.trim()) return

    // Check for duplicates
    if (fonts.some(f => f.value.toLowerCase() === newFontName.trim().toLowerCase())) {
      showError('Font already exists')
      return
    }

    const newFont = {
      name: newFontName.trim(),
      value: newFontName.trim(),
      category: 'serif', // Default to serif
      forDisplay: true,
      forImage: true
    }

    setFonts([...fonts, newFont])
    setNewFontName('')
    setShowAddModal(false)
    showSuccess(`Added "${newFontName.trim()}"`)
  }

  if (!user || !isAdmin(user.email)) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
          <p className="text-gray-700 dark:text-gray-300 mb-4">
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
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-amber-500"></div>
      </div>
    )
  }

  const displayFonts = fonts.filter(f => f.forDisplay)
  const imageFonts = fonts.filter(f => f.forImage)

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Font Management</h1>
              <p className="text-gray-700 dark:text-gray-300 mt-2">
                Manage fonts for display and image generation
              </p>
            </div>
            <Link
              href="/admin"
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
            >
              ← Back to Admin
            </Link>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
              <p className="text-sm text-gray-700 dark:text-gray-300">Display Fonts</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{displayFonts.length}</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
              <p className="text-sm text-gray-700 dark:text-gray-300">Image Fonts</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{imageFonts.length}</p>
            </div>
          </div>

          {/* Font List */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">All Fonts</h2>
              <button
                onClick={() => setShowAddModal(true)}
                className="px-4 py-2 bg-amber-700 text-white rounded-md hover:bg-amber-800 transition-colors flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add Font
              </button>
            </div>

            {/* Table Header */}
            <div className="grid grid-cols-12 gap-4 px-4 py-3 bg-gray-50 dark:bg-gray-700/50 text-sm font-medium text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700">
              <div className="col-span-5">Font Preview</div>
              <div className="col-span-2 text-center">Category</div>
              <div className="col-span-1 text-center">Display</div>
              <div className="col-span-1 text-center">Image</div>
              <div className="col-span-3 text-center">Actions</div>
            </div>

            {/* Font Rows */}
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {fonts.map((font, index) => (
                <div key={font.value} className="grid grid-cols-12 gap-4 px-4 py-3 items-center hover:bg-gray-50 dark:hover:bg-gray-700/30">
                  {/* Font Preview */}
                  <div className="col-span-5">
                    <span
                      className="text-lg text-gray-900 dark:text-white"
                      style={{ fontFamily: `'${font.value}', sans-serif` }}
                    >
                      {font.name}
                    </span>
                  </div>

                  {/* Category */}
                  <div className="col-span-2 text-center">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      font.category === 'serif'
                        ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
                        : 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                    }`}>
                      {font.category}
                    </span>
                  </div>

                  {/* Display Toggle */}
                  <div className="col-span-1 text-center">
                    <button
                      onClick={() => toggleFlag(index, 'forDisplay')}
                      className={`w-6 h-6 rounded border-2 flex items-center justify-center transition-colors ${
                        font.forDisplay
                          ? 'bg-green-500 border-green-500 text-white'
                          : 'border-gray-300 dark:border-gray-600'
                      }`}
                    >
                      {font.forDisplay && (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>
                  </div>

                  {/* Image Toggle */}
                  <div className="col-span-1 text-center">
                    <button
                      onClick={() => toggleFlag(index, 'forImage')}
                      className={`w-6 h-6 rounded border-2 flex items-center justify-center transition-colors ${
                        font.forImage
                          ? 'bg-green-500 border-green-500 text-white'
                          : 'border-gray-300 dark:border-gray-600'
                      }`}
                    >
                      {font.forImage && (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>
                  </div>

                  {/* Actions */}
                  <div className="col-span-3 flex items-center justify-center gap-1">
                    <button
                      onClick={() => moveFont(index, -1)}
                      disabled={index === 0}
                      className="p-1.5 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 rounded disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Move up"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                      </svg>
                    </button>
                    <button
                      onClick={() => moveFont(index, 1)}
                      disabled={index === fonts.length - 1}
                      className="p-1.5 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 rounded disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Move down"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    <button
                      onClick={() => deleteFont(index)}
                      className="p-1.5 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded"
                      title="Delete font"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Save Button */}
          <div className="mt-6 flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-3 bg-amber-700 text-white rounded-md hover:bg-amber-800 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {saving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Add Font Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Add Google Font</h3>
            <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">
              Enter the exact name of a Google Font (e.g., &quot;Roboto&quot;, &quot;Open Sans&quot;)
            </p>
            <input
              type="text"
              value={newFontName}
              onChange={(e) => setNewFontName(e.target.value)}
              placeholder="Font name"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md
                       bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                       focus:ring-2 focus:ring-amber-500 focus:border-amber-500 mb-4"
              onKeyDown={(e) => e.key === 'Enter' && addFont()}
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowAddModal(false)
                  setNewFontName('')
                }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={addFont}
                disabled={!newFontName.trim()}
                className="px-4 py-2 bg-amber-700 text-white rounded-md hover:bg-amber-800 transition-colors disabled:opacity-50"
              >
                Add Font
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
