'use client'

import { useState } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useRouter } from 'next/navigation'
import { devError } from '@/lib/utils'

/**
 * Heart-shaped like button with optimistic updates
 * Requires login - redirects to /auth/login if not authenticated
 */
export function LikeButton({ quoteId, initialCount = 0, initialLiked = false, size = 'sm' }) {
  const { user, supabase } = useAuth()
  const router = useRouter()
  const [liked, setLiked] = useState(initialLiked)
  const [count, setCount] = useState(initialCount)
  const [isAnimating, setIsAnimating] = useState(false)

  const handleLike = async (e) => {
    e.stopPropagation()

    // Require login
    if (!user) {
      router.push(`/auth/login?redirect=/q/${quoteId}`)
      return
    }

    // Optimistic update
    const newLiked = !liked
    setLiked(newLiked)
    setCount(prev => newLiked ? prev + 1 : Math.max(0, prev - 1))

    // Trigger animation on like
    if (newLiked) {
      setIsAnimating(true)
      setTimeout(() => setIsAnimating(false), 300)
    }

    // Persist to database
    try {
      if (newLiked) {
        const { error } = await supabase
          .from('user_likes')
          .insert({ user_id: user.id, quote_id: quoteId })

        // Handle duplicate (already liked)
        if (error && error.code === '23505') {
          // Already liked, just keep the optimistic state
          return
        }
      } else {
        await supabase
          .from('user_likes')
          .delete()
          .eq('user_id', user.id)
          .eq('quote_id', quoteId)
      }
    } catch (error) {
      // Revert optimistic update on error
      devError('Error toggling like:', error)
      setLiked(!newLiked)
      setCount(prev => newLiked ? prev - 1 : prev + 1)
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

  return (
    <button
      onClick={handleLike}
      className={`${buttonSizeClasses[size]} rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center gap-1.5 group transition-colors cursor-pointer`}
      aria-label={liked ? 'Unlike this quote' : 'Like this quote'}
      title={liked ? 'Unlike' : 'Like'}
    >
      <svg
        className={`${sizeClasses[size]} transition-all duration-200 ${
          isAnimating ? 'scale-125' : 'scale-100'
        } ${
          liked
            ? 'text-red-500'
            : 'text-gray-500 dark:text-gray-400 group-hover:text-red-400'
        }`}
        fill={liked ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={liked ? 0 : 2}
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
        />
      </svg>
      <span className={`text-sm ${liked ? 'text-red-500' : 'text-gray-500 dark:text-gray-400'}`}>
        {count > 0 ? count : ''}
      </span>
    </button>
  )
}
