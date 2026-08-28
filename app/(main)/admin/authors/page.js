'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useAuth } from '@/components/auth-provider'
import { isAdmin } from '@/lib/admin'
import { useRouter } from 'next/navigation'
import { useToast } from '@/hooks/useToast'
import { useAiSettings } from '@/hooks/useAiSettings'
import { AiSettingsCard } from '@/components/admin/ai-settings-card'
import { LoadingSpinner } from '@/components/skeletons/loading-spinner'

export default function AdminAuthorsPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const { showSuccess, showError } = useToast()
  const { aiModel, setAiModel, reasoningEffort, setReasoningEffort, reasoningEffortSupported, savingModel, fetchAiSettings, saveModel } = useAiSettings()

  const [authors, setAuthors] = useState([])
  const [stats, setStats] = useState({ total: 0, generated: 0, reviewed: 0 })
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(null) // authorSlug or 'all'
  const [editingAuthor, setEditingAuthor] = useState(null)
  const [filterMode, setFilterMode] = useState('pending') // 'pending' | 'all'

  // Auth check
  useEffect(() => {
    if (!authLoading && (!user || !isAdmin(user.email))) {
      router.push('/dashboard')
    }
  }, [user, authLoading, router])

  const fetchAuthors = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/authors')
      if (!res.ok) throw new Error('Failed to fetch authors')
      const data = await res.json()
      setAuthors(data.authors)
      setStats(data.stats)
    } catch (error) {
      showError('Failed to load authors')
    } finally {
      setLoading(false)
    }
  }, [showError])

  // Fetch authors and AI settings
  useEffect(() => {
    if (user && isAdmin(user.email)) {
      fetchAuthors()
      fetchAiSettings()
    }
  }, [user, fetchAuthors, fetchAiSettings])

  // Filter authors based on filter mode (must be before early returns)
  const filteredAuthors = useMemo(() => {
    if (filterMode === 'pending') {
      return authors.filter(author => !author.hasGeneratedContent)
    }
    if (filterMode === 'unreviewed') {
      return authors.filter(author => author.hasGeneratedContent && !author.ai_reviewed)
    }
    return authors
  }, [authors, filterMode])

  const regenerateBio = async (authorName) => {
    const res = await fetch('/api/admin/authors/generate-bio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ authorName }),
    })

    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to generate bio')
    }

    const data = await res.json()
    return data.author
  }

  const handleGenerateBio = async (authorName, slug) => {
    setGenerating(slug)
    try {
      await regenerateBio(authorName)
      showSuccess(`Generated bio for ${authorName}`)
      await fetchAuthors()
    } catch (error) {
      showError(error.message)
    } finally {
      setGenerating(null)
    }
  }

  const handleGenerateAll = async () => {
    setGenerating('all')
    try {
      const res = await fetch('/api/admin/authors/generate-all', {
        method: 'POST',
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Failed to generate bios')
      }

      const data = await res.json()
      showSuccess(`Generated ${data.generated} bios, ${data.failed} failed`)
      await fetchAuthors()
    } catch (error) {
      showError(error.message)
    } finally {
      setGenerating(null)
    }
  }

  const handleToggleReviewed = async (slug, currentValue) => {
    try {
      const res = await fetch('/api/admin/authors', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, updates: { ai_reviewed: !currentValue } }),
      })

      if (!res.ok) throw new Error('Failed to update')
      await fetchAuthors()
    } catch (error) {
      showError('Failed to update review status')
    }
  }

  if (authLoading || loading) {
    return <LoadingSpinner />
  }

  if (!user || !isAdmin(user.email)) {
    return null
  }

  return (
    <div className="min-h-screen py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Author Management
              </h1>
              <p className="text-gray-700 dark:text-gray-300 mt-1">
                Generate and manage AI-generated author bios for SEO
              </p>
            </div>
            <button
              onClick={handleGenerateAll}
              disabled={generating !== null}
              className="px-4 py-2 bg-amber-700 text-white rounded-lg hover:bg-amber-800 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {generating === 'all' ? 'Generating...' : 'Generate All Missing'}
            </button>
          </div>

          {/* AI Settings */}
          <AiSettingsCard
            aiModel={aiModel}
            setAiModel={setAiModel}
            reasoningEffort={reasoningEffort}
            setReasoningEffort={setReasoningEffort}
            reasoningEffortSupported={reasoningEffortSupported}
            savingModel={savingModel}
            saveModel={saveModel}
            helperText="Select the OpenAI model and reasoning effort for generating author bios."
          />

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
              <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.total}</p>
              <p className="text-sm text-gray-700 dark:text-gray-300">Total Authors</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
              <p className="text-3xl font-bold text-green-600">{stats.generated}</p>
              <p className="text-sm text-gray-700 dark:text-gray-300">Bios Generated</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
              <p className="text-3xl font-bold text-blue-600">{stats.reviewed}</p>
              <p className="text-sm text-gray-700 dark:text-gray-300">Reviewed</p>
            </div>
          </div>

          {/* Filter Toggle */}
          <div className="flex items-center gap-2 mb-4">
            <span id="filter-label" className="text-sm text-gray-700 dark:text-gray-300">Show:</span>
            <div
              role="tablist"
              aria-labelledby="filter-label"
              className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-700 p-1"
            >
              <button
                role="tab"
                aria-selected={filterMode === 'pending'}
                tabIndex={filterMode === 'pending' ? 0 : -1}
                onClick={() => setFilterMode('pending')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                  filterMode === 'pending'
                    ? 'bg-white dark:bg-gray-600 text-amber-700 dark:text-amber-300 shadow-sm'
                    : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Pending ({stats.total - stats.generated})
              </button>
              <button
                role="tab"
                aria-selected={filterMode === 'unreviewed'}
                tabIndex={filterMode === 'unreviewed' ? 0 : -1}
                onClick={() => setFilterMode('unreviewed')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                  filterMode === 'unreviewed'
                    ? 'bg-white dark:bg-gray-600 text-amber-700 dark:text-amber-300 shadow-sm'
                    : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Un-reviewed ({stats.generated - stats.reviewed})
              </button>
              <button
                role="tab"
                aria-selected={filterMode === 'all'}
                tabIndex={filterMode === 'all' ? 0 : -1}
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                  filterMode === 'all'
                    ? 'bg-white dark:bg-gray-600 text-amber-700 dark:text-amber-300 shadow-sm'
                    : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                All ({stats.total})
              </button>
            </div>
          </div>

          {/* Authors Table */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300">Author</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300">Books</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300">Quotes</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {filteredAuthors.map((author) => (
                  <tr key={author.slug} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{author.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">/{author.slug}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{author.bookCount}</td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{author.quoteCount}</td>
                    <td className="px-4 py-3">
                      {author.hasGeneratedContent ? (
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                            Generated
                          </span>
                          {author.ai_reviewed && (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                              Reviewed
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400">
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {!author.hasGeneratedContent ? (
                          <button
                            onClick={() => handleGenerateBio(author.name, author.slug)}
                            disabled={generating !== null}
                            className="text-sm text-amber-700 dark:text-amber-300 hover:underline disabled:opacity-50"
                          >
                            {generating === author.slug ? 'Generating...' : 'Generate'}
                          </button>
                        ) : (
                          <>
                            <button
                              onClick={() => setEditingAuthor(author)}
                              className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
                            >
                              View/Edit
                            </button>
                            <button
                              onClick={() => handleToggleReviewed(author.slug, author.ai_reviewed)}
                              className="text-sm text-gray-600 dark:text-gray-400 hover:underline"
                            >
                              {author.ai_reviewed ? 'Unmark' : 'Mark Reviewed'}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Empty State */}
            {filteredAuthors.length === 0 && (
              <div className="text-center py-8">
                <p className="text-gray-700 dark:text-gray-300">
                  {filterMode === 'pending'
                    ? 'All authors have generated bios!'
                    : filterMode === 'unreviewed'
                    ? 'All generated bios have been reviewed!'
                    : 'No authors found.'}
                </p>
              </div>
            )}
          </div>

          {/* Edit Modal */}
          {editingAuthor && (
            <EditAuthorModal
              author={editingAuthor}
              onClose={() => setEditingAuthor(null)}
              onRegenerate={async () => {
                try {
                  const regenerated = await regenerateBio(editingAuthor.name)
                  showSuccess(`Regenerated bio for ${editingAuthor.name}`)
                  await fetchAuthors()
                  return regenerated
                } catch (error) {
                  showError(error.message)
                  throw error
                }
              }}
              onSave={async (updates) => {
                try {
                  const res = await fetch('/api/admin/authors', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ slug: editingAuthor.slug, updates }),
                  })
                  if (!res.ok) throw new Error('Failed to save')
                  showSuccess('Author updated')
                  setEditingAuthor(null)
                  await fetchAuthors()
                } catch (error) {
                  showError('Failed to save changes')
                }
              }}
            />
          )}
        </div>
      </div>
    </div>
  )
}

function EditAuthorModal({ author, onClose, onRegenerate, onSave }) {
  const [formData, setFormData] = useState({
    bio_summary: author.bio_summary || '',
    writing_style: author.writing_style || '',
    notable_themes: author.notable_themes?.join(', ') || '',
    reader_appeal: author.reader_appeal || '',
  })
  const [saving, setSaving] = useState(false)
  const [regenerating, setRegenerating] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    await onSave({
      bio_summary: formData.bio_summary,
      writing_style: formData.writing_style,
      notable_themes: formData.notable_themes.split(',').map((t) => t.trim()).filter(Boolean),
      reader_appeal: formData.reader_appeal,
    })
    setSaving(false)
  }

  const handleRegenerate = async () => {
    if (!confirm(`Regenerate ${author.name}'s bio with OpenAI? This replaces the saved AI-generated content.`)) {
      return
    }

    setRegenerating(true)
    try {
      const regenerated = await onRegenerate()
      setFormData({
        bio_summary: regenerated.bio_summary || '',
        writing_style: regenerated.writing_style || '',
        notable_themes: regenerated.notable_themes?.join(', ') || '',
        reader_appeal: regenerated.reader_appeal || '',
      })
    } catch (error) {
      // The parent shows the API error.
    } finally {
      setRegenerating(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
            Edit: {author.name}
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Bio Summary
              </label>
              <textarea
                value={formData.bio_summary}
                onChange={(e) => setFormData({ ...formData, bio_summary: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Writing Style
              </label>
              <textarea
                value={formData.writing_style}
                onChange={(e) => setFormData({ ...formData, writing_style: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Notable Themes (comma-separated)
              </label>
              <input
                type="text"
                value={formData.notable_themes}
                onChange={(e) => setFormData({ ...formData, notable_themes: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Reader Appeal
              </label>
              <textarea
                value={formData.reader_appeal}
                onChange={(e) => setFormData({ ...formData, reader_appeal: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <button
              onClick={handleRegenerate}
              disabled={saving || regenerating}
              className="px-4 py-2 text-amber-700 dark:text-amber-300 border border-amber-700 dark:border-amber-300 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-950/30 disabled:opacity-50"
            >
              {regenerating ? 'Regenerating...' : 'Regenerate with AI'}
            </button>
            <button
              onClick={onClose}
              disabled={regenerating}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving || regenerating}
              className="px-4 py-2 bg-amber-700 text-white rounded-lg hover:bg-amber-800 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
