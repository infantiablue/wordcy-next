'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/components/auth-provider'
import { isAdmin } from '@/lib/admin'
import { formatDateShort, devError } from '@/lib/utils'

export default function AdminUserQuotesPage() {
  const { id } = useParams()
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)

  useEffect(() => {
    if (authLoading) return
    if (!user) return router.push('/auth/login')
    if (!isAdmin(user.email)) return router.push('/dashboard')

    const controller = new AbortController()
    const load = async () => {
      setLoading(true)
      try {
        const response = await fetch(`/api/admin/users/${id}?page=${page}`, { signal: controller.signal })
        if (!response.ok) throw new Error('Failed to load user quotes')
        const result = await response.json()
        if (!controller.signal.aborted) setData(result)
      } catch (error) {
        if (!controller.signal.aborted) {
          devError('Error loading user quotes:', error)
          setData({ error: 'User or saved quotes could not be loaded.' })
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    load()
    return () => controller.abort()
  }, [authLoading, id, page, router, user])

  if (authLoading || loading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-amber-600" /></div>
  }

  if (!data || data.error) {
    return <div className="min-h-screen flex items-center justify-center text-gray-700 dark:text-gray-300">{data?.error}</div>
  }

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <Link href="/admin/users" className="text-sm text-amber-700 dark:text-amber-300 hover:underline">← Back to users</Link>
          <header className="mt-4 mb-6">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{data.user.email}</h1>
            <p className="text-gray-700 dark:text-gray-300 mt-2">
              {data.user.username ? `@${data.user.username} · ` : ''}{data.total} saved {data.total === 1 ? 'quote' : 'quotes'} · Joined {formatDateShort(data.user.created_at)}
            </p>
          </header>

          <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-200 dark:divide-gray-700">
            {data.quotes.length ? data.quotes.map((quote) => (
              <article key={quote.id} className="p-5">
                <blockquote className="text-gray-900 dark:text-white leading-relaxed">&ldquo;{quote.content}&rdquo;</blockquote>
                <p className="mt-3 text-sm text-gray-700 dark:text-gray-300">{quote.books?.title || 'Unknown book'}{quote.books?.author ? ` by ${quote.books.author}` : ''}</p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Saved {formatDateShort(quote.saved_at)} · {quote.is_public ? 'Public quote' : 'Private quote'}</p>
                {quote.notes && <p className="mt-3 text-sm text-gray-700 dark:text-gray-300">Note: {quote.notes}</p>}
              </article>
            )) : <p className="p-5 text-gray-700 dark:text-gray-300">This user has not saved any quotes.</p>}
          </section>

          {data.totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between">
              <button type="button" onClick={() => setPage((current) => current - 1)} disabled={page === 1} className="px-4 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50">Previous</button>
              <span className="text-sm text-gray-700 dark:text-gray-300">Page {page} of {data.totalPages}</span>
              <button type="button" onClick={() => setPage((current) => current + 1)} disabled={page === data.totalPages} className="px-4 py-2 rounded-lg bg-amber-700 text-white hover:bg-amber-800 disabled:opacity-50">Next</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
