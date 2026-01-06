'use client'

import { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { CookieBanner } from './cookie-banner'
import { CookieModal } from './cookie-modal'

const CookieConsentContext = createContext({})

const STORAGE_KEY = 'cookieConsent'
const CONSENT_VERSION = 1
const RELOAD_DELAY_MS = 1500

// Helper function to load consent from localStorage (pure function, no hooks)
function loadConsentFromStorage() {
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
}

// Helper function to load GA4 script (pure function, no hooks)
function loadGA4Script(ga4Id, gaLoadedRef) {
  if (gaLoadedRef.current || !ga4Id) return

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ga4Id}`
  document.head.appendChild(script)

  window.dataLayer = window.dataLayer || []
  window.gtag = function() {
    window.dataLayer.push(arguments)
  }
  window.gtag('js', new Date())
  window.gtag('config', ga4Id)

  gaLoadedRef.current = true
}

/**
 * Cookie Consent Provider
 * GDPR-compliant consent management for GA4
 */
export function CookieConsentProvider({ children }) {
  const gaLoadedRef = useRef(false)
  const [mounted, setMounted] = useState(false)

  // Initialize state from localStorage (runs once, client-side only)
  const [initialState] = useState(() => {
    if (typeof window === 'undefined') {
      return { consent: null, showBanner: false }
    }
    const stored = loadConsentFromStorage()
    return {
      consent: stored,
      showBanner: stored === null
    }
  })

  const [consent, setConsent] = useState(initialState.consent)
  const [showBanner, setShowBanner] = useState(initialState.showBanner)
  const [showModal, setShowModal] = useState(false)

  // Memoize GA4_ID to avoid re-computation on every render
  const GA4_ID = useMemo(() => {
    if (typeof window === 'undefined') return ''
    return window.APP_CONFIG?.GA4_ID || process.env.NEXT_PUBLIC_GA4_ID || ''
  }, [])

  // Handle client-side mounting and GA4 loading
  // This is a standard pattern for SSR hydration - setState in effect is intentional here
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Required for SSR hydration
    setMounted(true)

    if (initialState.consent?.analytics) {
      loadGA4Script(GA4_ID, gaLoadedRef)
    }
  }, [GA4_ID, initialState.consent])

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

  // Wrapper to load GA4 using the helper
  const loadGA4 = useCallback(() => {
    loadGA4Script(GA4_ID, gaLoadedRef)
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
