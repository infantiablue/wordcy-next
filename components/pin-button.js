'use client'

import { useState } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useToast } from '@/hooks/useToast'
import { devError } from '@/lib/utils'

export function PinButton({ quoteId, pinnedQuotes = [], onPinnedChange }) {
  const { user, supabase } = useAuth()
  const { showSuccess, showError } = useToast()
  const [loading, setLoading] = useState(false)

  const isPinned = pinnedQuotes.includes(quoteId)

  const handleToggle = async (e) => {
    e.stopPropagation()
    if (!user || !supabase || loading) return

    setLoading(true)
    try {
      const newPinned = isPinned ? [] : [quoteId]

      const { error } = await supabase
        .from('profiles')
        .update({ pinned_quotes: newPinned })
        .eq('id', user.id)

      if (error) throw error
      onPinnedChange(newPinned)
      showSuccess(isPinned ? 'Quote unpinned from profile' : 'Quote pinned to your profile')
    } catch (err) {
      devError('Error updating pinned quotes:', err)
      showError('Failed to update pinned quotes')
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      title={isPinned ? 'Unpin from profile' : 'Pin to your profile'}
      className={`p-1.5 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed ${
        isPinned
          ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
          : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-amber-100 dark:hover:bg-amber-900/30 hover:text-amber-700 dark:hover:text-amber-300'
      }`}
      aria-label={isPinned ? 'Unpin from profile' : 'Pin to profile'}
    >
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    </button>
  )
}
