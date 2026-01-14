'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { isAdmin } from '@/lib/admin'
import { useToast } from '@/hooks/useToast'
import { devError } from '@/lib/utils'
import { SHARE_TEMPLATES, DEFAULT_TEMPLATE } from '@/lib/constants/share-templates'

// Sample quote for preview
const SAMPLE_QUOTE = {
  content: 'The only way to do great work is to love what you do. If you haven\'t found it yet, keep looking.',
}

const SAMPLE_BOOK = {
  title: 'Steve Jobs',
  author: 'Walter Isaacson',
}

export default function ShareSettingsPage() {
  const { user } = useAuth()
  const router = useRouter()
  const { showSuccess, showError } = useToast()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState(DEFAULT_TEMPLATE)
  const [initialTemplate, setInitialTemplate] = useState(DEFAULT_TEMPLATE)

  useEffect(() => {
    if (!user) {
      router.push('/auth/login')
      return
    }

    if (!isAdmin(user.email)) {
      router.push('/dashboard')
      return
    }

    fetchSettings()
  }, [user, router])

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/admin/share-settings')
      const data = await response.json()

      if (data.success && data.config) {
        setSelectedTemplate(data.config.share_template || DEFAULT_TEMPLATE)
        setInitialTemplate(data.config.share_template || DEFAULT_TEMPLATE)
      }
    } catch (error) {
      devError('Error fetching share settings:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const response = await fetch('/api/admin/share-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ share_template: selectedTemplate }),
      })

      const data = await response.json()

      if (data.success) {
        setInitialTemplate(selectedTemplate)
        showSuccess('Share template updated successfully')
      } else {
        showError(data.error || 'Failed to update settings')
      }
    } catch (error) {
      devError('Error saving share settings:', error)
      showError('Failed to update settings')
    } finally {
      setSaving(false)
    }
  }

  const hasChanges = selectedTemplate !== initialTemplate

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
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-amber-700"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Share Image Settings</h1>
              <p className="text-gray-700 dark:text-gray-300 mt-2">
                Configure the template used when users share quotes as images.
              </p>
            </div>
            <Link
              href="/admin"
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
            >
              &larr; Back to Admin
            </Link>
          </div>

          {/* Template Selection */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Select Template
            </h2>
            <p className="text-gray-700 dark:text-gray-300 mb-6">
              Choose the template style for quote images. This will apply to all user downloads and social media previews.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {SHARE_TEMPLATES.map((template) => (
                <button
                  key={template.id}
                  onClick={() => setSelectedTemplate(template.id)}
                  className={`relative text-left p-4 rounded-lg border-2 transition-all ${
                    selectedTemplate === template.id
                      ? 'border-amber-700 bg-amber-50 dark:bg-amber-900/20'
                      : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                  }`}
                >
                  {/* Preview thumbnail */}
                  <div className={`aspect-video rounded-md mb-4 overflow-hidden ${
                    template.id === 'editorial' ? 'bg-amber-50 dark:bg-gray-700' :
                    template.id === 'gradient' ? 'bg-gray-100 dark:bg-gray-700' :
                    'bg-white dark:bg-gray-700'
                  }`}>
                    <TemplatePreview templateId={template.id} />
                  </div>

                  {/* Template info */}
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">
                        {template.name}
                      </h3>
                      <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">
                        {template.description}
                      </p>
                    </div>
                    {selectedTemplate === template.id && (
                      <div className="flex-shrink-0 ml-2">
                        <div className="w-5 h-5 bg-amber-700 rounded-full flex items-center justify-center">
                          <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        </div>
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Format Info */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Available Formats
            </h2>
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              Users can download quote images in three formats:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="w-12 h-8 bg-amber-100 dark:bg-amber-900/30 rounded border border-amber-200 dark:border-amber-800 flex items-center justify-center text-xs font-medium text-amber-800 dark:text-amber-200">
                  16:9
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-white text-sm">Landscape</p>
                  <p className="text-xs text-gray-700 dark:text-gray-300">1200 × 675px</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="w-8 h-8 bg-amber-100 dark:bg-amber-900/30 rounded border border-amber-200 dark:border-amber-800 flex items-center justify-center text-xs font-medium text-amber-800 dark:text-amber-200">
                  1:1
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-white text-sm">Square</p>
                  <p className="text-xs text-gray-700 dark:text-gray-300">1080 × 1080px</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="w-6 h-10 bg-amber-100 dark:bg-amber-900/30 rounded border border-amber-200 dark:border-amber-800 flex items-center justify-center text-xs font-medium text-amber-800 dark:text-amber-200">
                  9:16
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-white text-sm">Story</p>
                  <p className="text-xs text-gray-700 dark:text-gray-300">1080 × 1920px</p>
                </div>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end gap-4">
            {hasChanges && (
              <button
                onClick={() => setSelectedTemplate(initialTemplate)}
                className="px-6 py-2 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
              >
                Reset
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={!hasChanges || saving}
              className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                hasChanges && !saving
                  ? 'bg-amber-700 text-white hover:bg-amber-800'
                  : 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
              }`}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Simple visual preview for each template
 */
function TemplatePreview({ templateId }) {
  const commonStyles = 'w-full h-full p-3 flex'

  switch (templateId) {
    case 'editorial':
      return (
        <div className={`${commonStyles} flex-row gap-2 bg-amber-50/50 dark:bg-gray-700`}>
          {/* Book cover placeholder */}
          <div className="w-8 h-12 bg-amber-200 dark:bg-amber-800 rounded shrink-0"></div>
          {/* Content area */}
          <div className="flex-1 flex flex-col justify-between">
            <div className="space-y-1">
              <div className="h-1.5 bg-gray-300 dark:bg-gray-500 rounded w-full"></div>
              <div className="h-1.5 bg-gray-300 dark:bg-gray-500 rounded w-4/5"></div>
              <div className="h-1.5 bg-gray-300 dark:bg-gray-500 rounded w-3/4"></div>
            </div>
            <div className="border-t border-gray-300 dark:border-gray-500 pt-1 flex justify-between items-end">
              <div className="space-y-0.5">
                <div className="h-1 bg-gray-400 dark:bg-gray-400 rounded w-12"></div>
                <div className="h-1 bg-gray-300 dark:bg-gray-500 rounded w-16"></div>
              </div>
              <div className="h-1 bg-amber-500 rounded w-6"></div>
            </div>
          </div>
        </div>
      )

    case 'gradient':
      return (
        <div className="w-full h-full flex flex-col bg-gray-100 dark:bg-gray-700">
          {/* Gradient bar */}
          <div className="h-1 bg-gradient-to-r from-amber-600 via-amber-500 to-amber-400"></div>
          {/* Content */}
          <div className="flex-1 p-3 flex flex-col items-center justify-center gap-2">
            <div className="space-y-1 w-full">
              <div className="h-1.5 bg-gray-300 dark:bg-gray-500 rounded w-4/5 mx-auto"></div>
              <div className="h-1.5 bg-gray-300 dark:bg-gray-500 rounded w-3/4 mx-auto"></div>
            </div>
            <div className="flex items-end gap-2 mt-1">
              <div className="w-5 h-8 bg-amber-200 dark:bg-amber-800 rounded"></div>
              <div className="space-y-0.5">
                <div className="h-1 bg-gray-400 dark:bg-gray-400 rounded w-10"></div>
                <div className="h-1 bg-gray-300 dark:bg-gray-500 rounded w-12"></div>
              </div>
            </div>
          </div>
        </div>
      )

    case 'book-hero':
      return (
        <div className={`${commonStyles} flex-row gap-3 items-center bg-white dark:bg-gray-700`}>
          {/* Large book cover */}
          <div className="w-12 h-16 bg-amber-200 dark:bg-amber-800 rounded shrink-0 shadow-md"></div>
          {/* Quote area */}
          <div className="flex-1 flex flex-col gap-2">
            <div className="space-y-1">
              <div className="h-1.5 bg-gray-300 dark:bg-gray-500 rounded w-full"></div>
              <div className="h-1.5 bg-gray-300 dark:bg-gray-500 rounded w-5/6"></div>
              <div className="h-1.5 bg-gray-300 dark:bg-gray-500 rounded w-4/5"></div>
            </div>
            <div className="space-y-0.5 mt-1">
              <div className="h-1 bg-gray-400 dark:bg-gray-400 rounded w-14"></div>
              <div className="h-1 bg-gray-300 dark:bg-gray-500 rounded w-16"></div>
            </div>
          </div>
        </div>
      )

    default:
      return null
  }
}
