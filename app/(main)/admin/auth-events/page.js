'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useRouter } from 'next/navigation'
import { useToast } from '@/hooks/useToast'
import { isAdmin } from '@/lib/admin'
import Link from 'next/link'

const EVENT_TYPES = [
  { value: '', label: 'All Events' },
  { value: 'signup_attempt', label: 'Signup Attempts' },
  { value: 'signup_success', label: 'Signup Success' },
  { value: 'signup_error', label: 'Signup Errors' },
  { value: 'login_attempt', label: 'Login Attempts' },
  { value: 'login_success', label: 'Login Success' },
  { value: 'login_error', label: 'Login Errors' },
  { value: 'callback_error', label: 'Callback Errors' }
]

const DATE_RANGES = [
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: 'all', label: 'All time' }
]

const getEventColor = (eventType) => {
  if (eventType.includes('success')) return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
  if (eventType.includes('error')) return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
  return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
}

const formatDate = (dateString) => {
  const date = new Date(dateString)
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export default function AuthEventsPage() {
  const { user } = useAuth()
  const router = useRouter()
  const { showError } = useToast()

  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [eventType, setEventType] = useState('')
  const [dateRange, setDateRange] = useState('7d')
  const [expandedId, setExpandedId] = useState(null)
  const [stats, setStats] = useState({ total: 0, successes: 0, errors: 0 })

  const fetchEvents = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (eventType) params.set('eventType', eventType)
      params.set('dateRange', dateRange)

      const response = await fetch(`/api/admin/auth-events?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setEvents(data.events || [])
        setStats(data.stats || { total: 0, successes: 0, errors: 0 })
      } else {
        showError('Failed to load auth events')
      }
    } catch (error) {
      showError('Failed to load auth events')
    } finally {
      setLoading(false)
    }
  }, [eventType, dateRange, showError])

  useEffect(() => {
    if (!user) {
      router.push('/auth/login')
      return
    }

    if (!isAdmin(user.email)) {
      router.push('/dashboard')
      return
    }

    fetchEvents()
  }, [user, router, fetchEvents])

  if (!user || !isAdmin(user.email)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
          <p className="text-gray-700 dark:text-gray-300 mb-4">
            You don&apos;t have permission to access this page.
          </p>
          <Link
            href="/dashboard"
            className="inline-block px-6 py-3 bg-amber-700 text-white rounded-lg hover:bg-amber-800 transition-colors"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Auth Events</h1>
              <p className="text-gray-700 dark:text-gray-300 mt-2">
                Monitor signup and login activity
              </p>
            </div>
            <Link
              href="/admin"
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
            >
              ← Back to Admin
            </Link>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
              <p className="text-sm text-gray-700 dark:text-gray-300">Total Events</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
              <p className="text-sm text-gray-700 dark:text-gray-300">Successful Auth</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.successes}</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
              <p className="text-sm text-gray-700 dark:text-gray-300">Errors</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.errors}</p>
            </div>
          </div>

          {/* Filters */}
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 mb-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Event Type
                </label>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {EVENT_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Date Range
                </label>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {DATE_RANGES.map((range) => (
                    <option key={range.value} value={range.value}>
                      {range.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <button
                  onClick={fetchEvents}
                  disabled={loading}
                  className="px-4 py-2 bg-amber-700 text-white rounded-lg hover:bg-amber-800 transition-colors disabled:opacity-50"
                >
                  {loading ? 'Loading...' : 'Refresh'}
                </button>
              </div>
            </div>
          </div>

          {/* Events List */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Recent Events ({events.length})
              </h2>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-amber-500"></div>
              </div>
            ) : events.length === 0 ? (
              <div className="text-center py-12 text-gray-700 dark:text-gray-300">
                No events found for the selected filters.
              </div>
            ) : (
              <div className="divide-y divide-gray-200 dark:divide-gray-700">
                {events.map((event) => (
                  <div key={event.id} className="p-4">
                    <div
                      className="flex items-center justify-between cursor-pointer"
                      onClick={() => setExpandedId(expandedId === event.id ? null : event.id)}
                    >
                      <div className="flex items-center gap-4">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getEventColor(event.event_type)}`}>
                          {event.event_type.replace(/_/g, ' ')}
                        </span>
                        <div>
                          <p className="text-sm text-gray-900 dark:text-white">
                            {event.provider && <span className="font-medium">{event.provider}</span>}
                            {event.email && <span className="ml-2 text-gray-700 dark:text-gray-300">{event.email}</span>}
                            {!event.provider && !event.email && <span className="text-gray-500">No details</span>}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                          {formatDate(event.created_at)}
                        </span>
                        <svg
                          className={`w-5 h-5 text-gray-500 transition-transform ${expandedId === event.id ? 'rotate-180' : ''}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>

                    {/* Expanded Details */}
                    {expandedId === event.id && (
                      <div className="mt-4 pl-4 border-l-2 border-gray-200 dark:border-gray-600 space-y-2">
                        {event.error_message && (
                          <div>
                            <span className="text-xs font-medium text-red-600 dark:text-red-400">Error:</span>
                            <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">{event.error_message}</p>
                          </div>
                        )}
                        {event.error_code && (
                          <div>
                            <span className="text-xs font-medium text-gray-700 dark:text-gray-300">Error Code:</span>
                            <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">{event.error_code}</span>
                          </div>
                        )}
                        {event.user_agent && (
                          <div>
                            <span className="text-xs font-medium text-gray-700 dark:text-gray-300">User Agent:</span>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 break-all">{event.user_agent}</p>
                          </div>
                        )}
                        {event.user_id && (
                          <div>
                            <span className="text-xs font-medium text-gray-700 dark:text-gray-300">User ID:</span>
                            <span className="ml-2 text-xs text-gray-500 dark:text-gray-400 font-mono">{event.user_id}</span>
                          </div>
                        )}
                        {event.ip_address && (
                          <div>
                            <span className="text-xs font-medium text-gray-700 dark:text-gray-300">IP Address:</span>
                            <span className="ml-2 text-xs text-gray-500 dark:text-gray-400 font-mono">{event.ip_address}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
