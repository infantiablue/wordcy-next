'use client'

import { createContext, useContext, useState, useEffect } from 'react'
import { useAuth } from '@/components/auth-provider'
import { devError } from '@/lib/utils'
import { DEFAULT_QUOTE_FONT } from '@/lib/constants/google-fonts'

const ShareSettingsContext = createContext({
  template: 'editorial',
  displayFont: DEFAULT_QUOTE_FONT,
  brandingUrl: 'wordcy.com',
  isLoading: true,
})

/**
 * Provider that fetches share template config once at app level
 * Eliminates N API calls when N share buttons are rendered
 * Also provides user's display font and personalized branding URL
 */
export function ShareSettingsProvider({ children }) {
  const { profile } = useAuth()
  const [template, setTemplate] = useState('editorial')
  const [isLoading, setIsLoading] = useState(true)

  // Get user's display font preference (default: Crimson Text)
  const displayFont = profile?.display_font || DEFAULT_QUOTE_FONT

  // Generate personalized branding URL
  const brandingUrl = profile?.username
    ? `wordcy.com/u/${profile.username}`
    : 'wordcy.com'

  useEffect(() => {
    const fetchTemplate = async () => {
      try {
        // Always fetch fresh data - no browser caching
        const response = await fetch('/api/admin/share-settings', {
          cache: 'no-store',
        })
        const data = await response.json()

        if (data.success && data.config?.share_template) {
          setTemplate(data.config.share_template)
        }
      } catch (error) {
        devError('Failed to fetch share template:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchTemplate()
  }, [])

  return (
    <ShareSettingsContext.Provider value={{ template, displayFont, brandingUrl, isLoading }}>
      {children}
    </ShareSettingsContext.Provider>
  )
}

/**
 * Hook to access share settings from context
 * @returns {{ template: string, displayFont: string, brandingUrl: string, isLoading: boolean }}
 */
export function useShareSettings() {
  return useContext(ShareSettingsContext)
}
