/**
 * Analytics utility for tracking custom events in GA4
 * Only fires if user has consented to analytics cookies (gtag available)
 */

export const GA_EVENTS = {
  SIGN_UP: 'sign_up',

  // User actions
  QUOTE_SAVED: 'quote_saved',
  QUOTE_UNSAVED: 'quote_unsaved',
  QUOTE_SHARED: 'quote_shared',

  // Search
  SEARCH_PERFORMED: 'search_performed',

  // Engagement
  ZEN_MODE_ENTERED: 'zen_mode_entered',
  EXPLORE_SHUFFLED: 'explore_shuffled',
}

/**
 * Track a custom event in GA4
 * Safe to call even if GA4 not loaded (consent not given)
 * @param {string} eventName - Event name from GA_EVENTS
 * @param {Object} params - Event parameters
 */
export function trackEvent(eventName, params = {}) {
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', eventName, params)
  }
}
