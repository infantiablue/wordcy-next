'use client'

import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { CookieBanner } from './cookie-banner'
import { CookieModal } from './cookie-modal'

const CookieConsentContext = createContext({})

const STORAGE_KEY = 'cookieConsent'
const CONSENT_VERSION = 1
const RELOAD_DELAY_MS = 1500

/**
 * Cookie Consent Provider
 * GDPR-compliant consent management for GA4
 */
export function CookieConsentProvider({ children }) {
  const [consent, setConsent] = useState(null)
  const [showBanner, setShowBanner] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [mounted, setMounted] = useState(false)
  const gaLoadedRef = useRef(false)

  const GA4_ID = typeof window !== 'undefined'
    ? window.APP_CONFIG?.GA4_ID || process.env.NEXT_PUBLIC_GA4_ID || ''
    : ''

  // Load consent from localStorage on mount
  useEffect(() => {
    setMounted(true)
    const stored = loadConsent()
    if (stored === null) {
      setShowBanner(true)
    } else {
      setConsent(stored)
      if (stored.analytics) {
        loadGA4()
      }
    }
  }, [])

  // Load consent from localStorage
  const loadConsent = useCallback(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (!stored) return null

      const parsed = JSON.parse(stored)
      if (parsed.version !== CONSENT_VERSION) {
        return null
      }
      return parsed
    } catch {
      return null
    }
  }, [])

  // Save consent to localStorage
  const saveConsent = useCallback((analyticsEnabled) => {
    const newConsent = {
      version: CONSENT_VERSION,
      timestamp: new Date().toISOString(),
      essential: true,
      analytics: analyticsEnabled
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newConsent))
      setConsent(newConsent)
    } catch (e) {
      console.error('[CookieConsent] Failed to save consent:', e)
    }
  }, [])

  // Dynamically load GA4 script
  const loadGA4 = useCallback(() => {
    if (gaLoadedRef.current || !GA4_ID) return

    const script = document.createElement('script')
    script.async = true
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`
    document.head.appendChild(script)

    window.dataLayer = window.dataLayer || []
    window.gtag = function() {
      window.dataLayer.push(arguments)
    }
    window.gtag('js', new Date())
    window.gtag('config', GA4_ID)

    gaLoadedRef.current = true
  }, [GA4_ID])

  // Clear GA cookies
  const clearGACookies = useCallback(() => {
    const cookies = document.cookie.split(';')
    const hostname = window.location.hostname

    cookies.forEach((cookie) => {
      const name = cookie.split('=')[0].trim()
      if (name.startsWith('_ga')) {
        const domains = [hostname, '.' + hostname, '']
        domains.forEach((domain) => {
          const domainPart = domain ? `; domain=${domain}` : ''
          document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/${domainPart}`
        })
      }
    })
  }, [])

  // Accept all cookies
  const acceptAll = useCallback(() => {
    saveConsent(true)
    loadGA4()
    setShowBanner(false)
    setShowModal(false)
    return { type: 'success', message: 'Cookie preferences saved' }
  }, [saveConsent, loadGA4])

  // Reject non-essential cookies
  const rejectNonEssential = useCallback(() => {
    saveConsent(false)
    setShowBanner(false)
    setShowModal(false)
    return { type: 'info', message: 'Only essential cookies enabled' }
  }, [saveConsent])

  // Save preferences from modal
  const savePreferences = useCallback((analyticsEnabled) => {
    const previousAnalytics = consent?.analytics
    saveConsent(analyticsEnabled)

    if (analyticsEnabled && !previousAnalytics) {
      loadGA4()
    } else if (!analyticsEnabled && previousAnalytics) {
      clearGACookies()
      setShowModal(false)
      setShowBanner(false)
      setTimeout(() => window.location.reload(), RELOAD_DELAY_MS)
      return { type: 'info', message: 'Analytics disabled. Reloading to apply changes...' }
    }

    setShowModal(false)
    setShowBanner(false)
    return { type: 'success', message: 'Cookie preferences saved' }
  }, [consent, saveConsent, loadGA4, clearGACookies])

  // Open preferences modal
  const openPreferences = useCallback(() => {
    setShowModal(true)
  }, [])

  // Close preferences modal
  const closePreferences = useCallback(() => {
    setShowModal(false)
  }, [])

  // Check consent status
  const hasConsented = useCallback(() => consent !== null, [consent])
  const hasAnalyticsConsent = useCallback(() => consent?.analytics === true, [consent])

  const value = {
    consent,
    showBanner,
    showModal,
    acceptAll,
    rejectNonEssential,
    savePreferences,
    openPreferences,
    closePreferences,
    hasConsented,
    hasAnalyticsConsent
  }

  return (
    <CookieConsentContext.Provider value={value}>
      {children}
      {mounted && showBanner && <CookieBanner />}
      {mounted && showModal && <CookieModal />}
    </CookieConsentContext.Provider>
  )
}

export function useCookieConsent() {
  const context = useContext(CookieConsentContext)
  if (!context || Object.keys(context).length === 0) {
    return {
      acceptAll: () => {},
      rejectNonEssential: () => {},
      savePreferences: () => {},
      openPreferences: () => {},
      closePreferences: () => {},
      hasConsented: () => false,
      hasAnalyticsConsent: () => false,
      consent: null
    }
  }
  return context
}
