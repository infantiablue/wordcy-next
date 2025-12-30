import '@testing-library/jest-dom'

// Mock Next.js Web API globals
const { TextEncoder, TextDecoder } = require('util')
global.TextEncoder = TextEncoder
global.TextDecoder = TextDecoder

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter() {
    return {
      push: jest.fn(),
      replace: jest.fn(),
      back: jest.fn(),
      forward: jest.fn(),
      refresh: jest.fn(),
      prefetch: jest.fn(),
    }
  },
  useSearchParams() {
    return new URLSearchParams()
  },
  usePathname() {
    return '/'
  }
}))

// Mock environment variables
process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-key'
process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY = 'test-google-books-key'

// Mock fetch globally
global.fetch = jest.fn()

// Suppress expected warnings/errors that clutter test output
const originalError = console.error
global.console.error = (...args) => {
  // Filter out JSDOM navigation errors
  if (
    args[0] &&
    typeof args[0] === 'object' &&
    args[0].type === 'not implemented' &&
    args[0].message &&
    args[0].message.includes('navigation (except hash changes)')
  ) {
    return // Suppress this error
  }

  // Filter out React act() warnings - these are expected in async component tests
  if (
    typeof args[0] === 'string' &&
    args[0].includes('inside a test was not wrapped in act')
  ) {
    return // Suppress React act() warnings
  }

  // Call original console.error for other messages
  originalError(...args)
}

// Mock other console methods for cleaner test output
global.console.log = jest.fn()
global.console.warn = jest.fn()