'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useRouter } from 'next/navigation'
import { devError } from '@/lib/utils'
import { trackEvent, GA_EVENTS } from '@/lib/analytics'

/**
 * Bookmark-shaped save button with optimistic updates
 * Mirrors LikeButton pattern - icon + count in one interactive element
 * Requires login - redirects to /auth/login if not authenticated
 */
export function SaveButton({ quoteId, initialCount = 0, initialSaved = false, size = 'sm', onUnsave = null }) {
  const { user, supabase } = useAuth()
  const router = useRouter()
  const [saved, setSaved] = useState(initialSaved)
  const [count, setCount] = useState(initialCount)
  const [isAnimating, setIsAnimating] = useState(false)
  // Skip DB check if quote is known to be saved (initialSaved=true)
  const [checkComplete, setCheckComplete] = useState(initialSaved)

  // Check if already saved on mount (only when initialSaved is false/not provided)
  useEffect(() => {
    // Skip DB query if quote is already known to be saved
    if (initialSaved || !user || !supabase) return

    let cancelled = false
    supabase
      .from('user_saves')
      .select('id')
      .eq('user_id', user.id)
      .eq('quote_id', quoteId)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) {
          setSaved(!!data)
          setCheckComplete(true)
        }
      })

    return () => { cancelled = true }
  }, [user, supabase, quoteId, initialSaved])

  // Derive checking state: only show skeleton when user exists but check hasn't completed
  const checking = user && supabase && !checkComplete

  const handleSave = async (e) => {
    e.stopPropagation()

    // Require login
    if (!user) {
      router.push(`/auth/login?redirect=/q/${quoteId}`)
      return
    }

    // Optimistic update
    const newSaved = !saved
    setSaved(newSaved)
    setCount(prev => newSaved ? prev + 1 : Math.max(0, prev - 1))

    // Trigger animation on save
    if (newSaved) {
      setIsAnimating(true)
      setTimeout(() => setIsAnimating(false), 300)
    }

    // Persist to database
    try {
      if (newSaved) {
        const { error } = await supabase
          .from('user_saves')
          .insert({ user_id: user.id, quote_id: quoteId })

        // Handle duplicate (already saved)
        if (error && error.code === '23505') {
          // Already saved, just keep the optimistic state
          return
        }
        // Track successful save
        trackEvent(GA_EVENTS.QUOTE_SAVED, { quote_id: quoteId })
      } else {
        await supabase
          .from('user_saves')
          .delete()
          .eq('user_id', user.id)
          .eq('quote_id', quoteId)

        // Notify parent that quote was unsaved (for removal from list)
        if (onUnsave) {
          onUnsave(quoteId)
        }
        // Track successful unsave
        trackEvent(GA_EVENTS.QUOTE_UNSAVED, { quote_id: quoteId })
      }
    } catch (error) {
      // Revert optimistic update on error
      devError('Error toggling save:', error)
      setSaved(!newSaved)
      setCount(prev => newSaved ? prev - 1 : prev + 1)
    }
  }

  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  }

  const buttonSizeClasses = {
    sm: 'p-1.5',
    md: 'p-2',
    lg: 'p-2.5'
  }

  // Show skeleton during checking to prevent layout shift
  if (checking) {
    return (
      <div
        className={`${buttonSizeClasses[size]} rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center gap-1.5`}
        aria-hidden="true"
      >
        <div className={`${sizeClasses[size]} bg-gray-200 dark:bg-gray-600 rounded animate-pulse`} />
      </div>
    )
  }

  return (
    <button
      onClick={handleSave}
      className={`${buttonSizeClasses[size]} rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center gap-1.5 group transition-colors cursor-pointer`}
      aria-label={saved ? 'Remove from collection' : 'Save to collection'}
      title={saved ? 'Saved to collection' : 'Save to collection'}
    >
      <svg
        className={`${sizeClasses[size]} transition-all duration-200 ${
          isAnimating ? 'scale-125' : 'scale-100'
        } ${
          saved
            ? 'text-amber-500'
            : 'text-gray-700 dark:text-gray-300 group-hover:text-amber-400'
        }`}
        fill={saved ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={saved ? 0 : 2}
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
        />
      </svg>
      <span className={`text-sm ${saved ? 'text-amber-500' : 'text-gray-700 dark:text-gray-300'}`}>
        {count > 0 ? count : ''}
      </span>
    </button>
  )
}
