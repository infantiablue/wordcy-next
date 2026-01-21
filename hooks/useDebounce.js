import { useState, useEffect, useRef, useCallback } from 'react'

/**
 * Hook to debounce a value
 * Returns the debounced value after the specified delay
 *
 * @param {any} value - Value to debounce
 * @param {number} delay - Debounce delay in milliseconds (default: 300)
 * @returns {any} - Debounced value
 *
 * @example
 * const debouncedSearch = useDebounce(searchQuery, 300)
 */
export function useDebounce(value, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(timer)
    }
  }, [value, delay])

  return debouncedValue
}

/**
 * Hook to create a debounced callback function
 * Useful when you need to debounce a function call rather than a value
 *
 * @param {Function} callback - Function to debounce
 * @param {number} delay - Debounce delay in milliseconds (default: 300)
 * @returns {Function} - Debounced function that can be called
 *
 * @example
 * const debouncedSave = useDebouncedCallback((data) => saveData(data), 500)
 * // Call it: debouncedSave(formData)
 *
 * @note Currently unused but available for refactoring inline debounce patterns
 * in explore-client.js and admin/crawled-content/page.js
 */
export function useDebouncedCallback(callback, delay = 300) {
  const timeoutRef = useRef(null)
  const callbackRef = useRef(callback)

  // Keep callback ref updated
  useEffect(() => {
    callbackRef.current = callback
  }, [callback])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  const debouncedCallback = useCallback(
    (...args) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }

      timeoutRef.current = setTimeout(() => {
        callbackRef.current(...args)
      }, delay)
    },
    [delay]
  )

  return debouncedCallback
}
