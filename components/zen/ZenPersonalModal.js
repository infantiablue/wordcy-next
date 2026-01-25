'use client'

import { useEffect, useCallback } from 'react'
import Link from 'next/link'

/**
 * ZenPersonalModal - Modal shown when unauthenticated user tries to access personal quotes
 * Encourages signup to unlock personalized Zen Mode experience
 */
export function ZenPersonalModal({ isOpen, onClose }) {
  // Handle escape key to close modal
  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Escape') {
        onClose()
      }
    },
    [onClose]
  )

  // Handle body scroll lock and keyboard events
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', handleKeyDown)
    } else {
      document.body.style.overflow = ''
    }

    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, handleKeyDown])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={(e) => {
        // Close on backdrop click
        if (e.target === e.currentTarget) {
          onClose()
        }
      }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="zen-personal-modal-title"
        className="relative bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-8 border border-white/10"
      >
        {/* Close button */}
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-2 text-white/50 hover:text-white/80 transition-colors rounded-full hover:bg-white/10"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Icon */}
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-500/20 to-orange-500/20 flex items-center justify-center">
            <svg className="w-10 h-10 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
              />
            </svg>
          </div>
        </div>

        {/* Content */}
        <h2 id="zen-personal-modal-title" className="text-2xl font-bold text-white text-center mb-3">
          Create Your Personal Sanctuary
        </h2>
        <p className="text-gray-300 text-center mb-8 leading-relaxed">
          Save your first 5 quotes to unlock a personalized Zen experience with your own favorites.
        </p>

        {/* CTAs */}
        <div className="space-y-3">
          <Link
            href="/auth/signup?redirect=/zen"
            className="block w-full px-6 py-3 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-xl font-semibold text-center hover:from-amber-700 hover:to-orange-700 transition-all shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40"
          >
            Start Saving Quotes
          </Link>
          <button
            onClick={onClose}
            className="block w-full px-6 py-3 bg-white/10 text-white rounded-xl font-medium text-center hover:bg-white/20 transition-colors"
          >
            Explore Public Quotes
          </button>
        </div>

        {/* Footer note */}
        <p className="text-gray-500 text-xs text-center mt-6">
          Free forever. No credit card required.
        </p>
      </div>
    </div>
  )
}
