/**
 * Unit tests for the email service
 * Tests graceful degradation, error handling, and fire-and-forget pattern
 */

// Mock Resend before importing email module
jest.mock('resend', () => ({
  Resend: jest.fn().mockImplementation(() => ({
    emails: {
      send: jest.fn(),
    },
  })),
}))

// Mock the WelcomeEmail component
jest.mock('@/lib/emails/welcome', () => ({
  __esModule: true,
  default: jest.fn(() => '<div>Welcome Email</div>'),
}))

describe('Email Service', () => {
  let originalEnv
  let consoleWarnSpy
  let consoleErrorSpy

  beforeEach(() => {
    // Save original environment
    originalEnv = { ...process.env }

    // Mock console methods
    consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})

    // Clear module cache to allow fresh imports with different env vars
    jest.resetModules()
  })

  afterEach(() => {
    // Restore original environment
    process.env = originalEnv

    // Restore console methods
    consoleWarnSpy.mockRestore()
    consoleErrorSpy.mockRestore()

    jest.clearAllMocks()
  })

  describe('Module Initialization', () => {
    it('should warn when RESEND_API_KEY is not configured', async () => {
      delete process.env.RESEND_API_KEY

      // Import fresh module
      await import('@/lib/email')

      expect(consoleWarnSpy).toHaveBeenCalledWith(
        '[Email] RESEND_API_KEY not configured. Emails will be skipped.'
      )
    })

    it('should not warn when RESEND_API_KEY is configured', async () => {
      process.env.RESEND_API_KEY = 'test-api-key'

      // Import fresh module
      await import('@/lib/email')

      expect(consoleWarnSpy).not.toHaveBeenCalledWith(
        '[Email] RESEND_API_KEY not configured. Emails will be skipped.'
      )
    })
  })

  describe('sendWelcomeEmail', () => {
    describe('when Resend is not configured', () => {
      it('should skip sending and log warning', async () => {
        delete process.env.RESEND_API_KEY

        const { sendWelcomeEmail } = await import('@/lib/email')

        await sendWelcomeEmail('test@example.com', 'Test User')

        expect(consoleWarnSpy).toHaveBeenCalledWith(
          '[Email] Resend not configured, skipping welcome email to:',
          'test@example.com'
        )
      })

      it('should not throw errors (fire-and-forget pattern)', async () => {
        delete process.env.RESEND_API_KEY

        const { sendWelcomeEmail } = await import('@/lib/email')

        // Should not throw
        await expect(
          sendWelcomeEmail('test@example.com', 'Test User')
        ).resolves.not.toThrow()
      })
    })

    describe('when Resend is configured', () => {
      beforeEach(() => {
        process.env.RESEND_API_KEY = 'test-api-key'
      })

      it('should send email with correct parameters', async () => {
        const { Resend } = require('resend')
        const mockSend = jest.fn().mockResolvedValue({ data: { id: 'msg-123' } })
        Resend.mockImplementation(() => ({
          emails: { send: mockSend },
        }))

        const { sendWelcomeEmail } = await import('@/lib/email')
        await sendWelcomeEmail('test@example.com', 'Test User')

        expect(mockSend).toHaveBeenCalledWith({
          from: 'Wordcy <noreply@wordcy.com>',
          to: 'test@example.com',
          subject: 'Your first share-image is one quote away',
          react: expect.anything(),
        })
      })

      // REGRESSION GUARD: lock the sharer-rebrand subject. If a future edit
      // accidentally reverts to "Welcome to Wordcy!" or anything saver-shaped,
      // this test fires before the regression ships.
      it('should use the locked sharer-positioned subject line', async () => {
        const { Resend } = require('resend')
        const mockSend = jest.fn().mockResolvedValue({ data: { id: 'msg-123' } })
        Resend.mockImplementation(() => ({
          emails: { send: mockSend },
        }))

        const { sendWelcomeEmail } = await import('@/lib/email')
        await sendWelcomeEmail('test@example.com', 'Test User')

        const callArgs = mockSend.mock.calls[0][0]
        expect(callArgs.subject).toBe('Your first share-image is one quote away')
        // No saver-shaped fallback subjects
        expect(callArgs.subject).not.toMatch(/welcome to wordcy/i)
        // No auto-post claims (auto-post feature is deferred for launch)
        expect(callArgs.subject).not.toMatch(/auto.?post/i)
      })

      it('should use default name when not provided', async () => {
        const { Resend } = require('resend')
        const mockSend = jest.fn().mockResolvedValue({ data: { id: 'msg-123' } })
        Resend.mockImplementation(() => ({
          emails: { send: mockSend },
        }))

        const WelcomeEmail = require('@/lib/emails/welcome').default

        const { sendWelcomeEmail } = await import('@/lib/email')
        await sendWelcomeEmail('test@example.com')

        expect(WelcomeEmail).toHaveBeenCalledWith({ name: 'there' })
      })

      it('should handle Resend API errors gracefully', async () => {
        const { Resend } = require('resend')
        const mockSend = jest.fn().mockResolvedValue({
          error: { message: 'Invalid API key' },
        })
        Resend.mockImplementation(() => ({
          emails: { send: mockSend },
        }))

        const { sendWelcomeEmail } = await import('@/lib/email')

        // Should not throw (fire-and-forget pattern)
        await expect(
          sendWelcomeEmail('test@example.com', 'Test User')
        ).resolves.not.toThrow()

        expect(consoleErrorSpy).toHaveBeenCalledWith(
          '[Email] Failed to send welcome email:',
          { message: 'Invalid API key' }
        )
      })

      it('should handle network/exception errors gracefully', async () => {
        const { Resend } = require('resend')
        const mockSend = jest.fn().mockRejectedValue(new Error('Network error'))
        Resend.mockImplementation(() => ({
          emails: { send: mockSend },
        }))

        const { sendWelcomeEmail } = await import('@/lib/email')

        // Should not throw (fire-and-forget pattern)
        await expect(
          sendWelcomeEmail('test@example.com', 'Test User')
        ).resolves.not.toThrow()

        expect(consoleErrorSpy).toHaveBeenCalledWith(
          '[Email] Error sending welcome email:',
          expect.any(Error)
        )
      })
    })
  })

  describe('Fire-and-forget pattern', () => {
    it('should complete immediately without blocking', async () => {
      process.env.RESEND_API_KEY = 'test-api-key'

      const { Resend } = require('resend')
      // Simulate slow email send
      const mockSend = jest.fn().mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 1000))
      )
      Resend.mockImplementation(() => ({
        emails: { send: mockSend },
      }))

      const { sendWelcomeEmail } = await import('@/lib/email')

      const start = Date.now()
      // Don't await - fire-and-forget
      sendWelcomeEmail('test@example.com', 'Test User')
      const elapsed = Date.now() - start

      // Should return immediately, not wait for 1000ms
      expect(elapsed).toBeLessThan(100)
    })
  })
})
