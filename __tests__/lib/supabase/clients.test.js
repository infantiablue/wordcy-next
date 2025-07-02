/**
 * @jest-environment node
 */

import { createClient as createBrowserClient } from '@/lib/supabase/client'
import { createClient as createServerClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'

// Mock Supabase SSR
jest.mock('@supabase/ssr', () => ({
  createBrowserClient: jest.fn(),
  createServerClient: jest.fn()
}))

// Mock Supabase JS
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn()
}))

// Mock Next.js headers
jest.mock('next/headers', () => ({
  cookies: jest.fn()
}))

import { createBrowserClient as mockCreateBrowserClient, createServerClient as mockCreateServerClient } from '@supabase/ssr'
import { createClient as mockCreateClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

describe('Supabase Clients', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    
    // Set default environment variables
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-key'
  })

  afterEach(() => {
    // Clean up environment variables
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    delete process.env.SUPABASE_SERVICE_ROLE_KEY
  })

  describe('Browser Client', () => {
    it('should create browser client with correct parameters', () => {
      const mockClient = { auth: {}, from: jest.fn() }
      mockCreateBrowserClient.mockReturnValue(mockClient)

      const client = createBrowserClient()

      expect(mockCreateBrowserClient).toHaveBeenCalledWith(
        'https://test.supabase.co',
        'test-anon-key'
      )
      expect(client).toBe(mockClient)
    })

    it('should use environment variables', () => {
      const mockClient = { auth: {}, from: jest.fn() }
      mockCreateBrowserClient.mockReturnValue(mockClient)

      // Change environment variables
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://custom.supabase.co'
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'custom-anon-key'

      createBrowserClient()

      expect(mockCreateBrowserClient).toHaveBeenCalledWith(
        'https://custom.supabase.co',
        'custom-anon-key'
      )
    })

    it('should handle undefined environment variables', () => {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL
      delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

      const mockClient = { auth: {}, from: jest.fn() }
      mockCreateBrowserClient.mockReturnValue(mockClient)

      createBrowserClient()

      expect(mockCreateBrowserClient).toHaveBeenCalledWith(
        undefined,
        undefined
      )
    })
  })

  describe('Server Client', () => {
    const mockCookieStore = {
      getAll: jest.fn(),
      set: jest.fn()
    }

    beforeEach(() => {
      cookies.mockResolvedValue(mockCookieStore)
      mockCookieStore.getAll.mockReturnValue([
        { name: 'test-cookie', value: 'test-value' }
      ])
    })

    it('should create server client with correct parameters and cookie handling', async () => {
      const mockClient = { auth: {}, from: jest.fn() }
      mockCreateServerClient.mockReturnValue(mockClient)

      const client = await createServerClient()

      expect(mockCreateServerClient).toHaveBeenCalledWith(
        'https://test.supabase.co',
        'test-anon-key',
        expect.objectContaining({
          cookies: expect.objectContaining({
            getAll: expect.any(Function),
            setAll: expect.any(Function)
          })
        })
      )
      expect(client).toBe(mockClient)
    })

    it('should implement getAll cookies method correctly', async () => {
      const mockClient = { auth: {}, from: jest.fn() }
      mockCreateServerClient.mockReturnValue(mockClient)

      await createServerClient()

      const cookieConfig = mockCreateServerClient.mock.calls[0][2]
      const result = cookieConfig.cookies.getAll()

      expect(mockCookieStore.getAll).toHaveBeenCalled()
      expect(result).toEqual([{ name: 'test-cookie', value: 'test-value' }])
    })

    it('should implement setAll cookies method correctly', async () => {
      const mockClient = { auth: {}, from: jest.fn() }
      mockCreateServerClient.mockReturnValue(mockClient)

      await createServerClient()

      const cookieConfig = mockCreateServerClient.mock.calls[0][2]
      const cookiesToSet = [
        { name: 'cookie1', value: 'value1', options: { httpOnly: true } },
        { name: 'cookie2', value: 'value2', options: { secure: true } }
      ]

      cookieConfig.cookies.setAll(cookiesToSet)

      expect(mockCookieStore.set).toHaveBeenCalledWith('cookie1', 'value1', { httpOnly: true })
      expect(mockCookieStore.set).toHaveBeenCalledWith('cookie2', 'value2', { secure: true })
    })

    it('should handle setAll cookies errors gracefully', async () => {
      const mockClient = { auth: {}, from: jest.fn() }
      mockCreateServerClient.mockReturnValue(mockClient)
      
      // Mock set to throw an error
      mockCookieStore.set.mockImplementation(() => {
        throw new Error('Server Component error')
      })

      await createServerClient()

      const cookieConfig = mockCreateServerClient.mock.calls[0][2]
      const cookiesToSet = [{ name: 'cookie1', value: 'value1', options: {} }]

      // Should not throw an error
      expect(() => {
        cookieConfig.cookies.setAll(cookiesToSet)
      }).not.toThrow()
    })

    it('should use environment variables', async () => {
      const mockClient = { auth: {}, from: jest.fn() }
      mockCreateServerClient.mockReturnValue(mockClient)

      // Change environment variables
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://server.supabase.co'
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'server-anon-key'

      await createServerClient()

      expect(mockCreateServerClient).toHaveBeenCalledWith(
        'https://server.supabase.co',
        'server-anon-key',
        expect.any(Object)
      )
    })

    it('should handle cookies function returning a Promise', async () => {
      const mockClient = { auth: {}, from: jest.fn() }
      mockCreateServerClient.mockReturnValue(mockClient)

      const client = await createServerClient()

      expect(cookies).toHaveBeenCalled()
      expect(client).toBe(mockClient)
    })
  })

  describe('Service Client', () => {
    it('should create service client with correct parameters', () => {
      const mockClient = { auth: {}, from: jest.fn() }
      mockCreateClient.mockReturnValue(mockClient)

      const client = createServiceClient()

      expect(mockCreateClient).toHaveBeenCalledWith(
        'https://test.supabase.co',
        'test-service-key',
        {
          auth: {
            autoRefreshToken: false,
            persistSession: false
          }
        }
      )
      expect(client).toBe(mockClient)
    })

    it('should throw error when SUPABASE_URL is missing', () => {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL

      expect(() => {
        createServiceClient()
      }).toThrow('Missing Supabase service role configuration')
    })

    it('should throw error when SUPABASE_SERVICE_ROLE_KEY is missing', () => {
      delete process.env.SUPABASE_SERVICE_ROLE_KEY

      expect(() => {
        createServiceClient()
      }).toThrow('Missing Supabase service role configuration')
    })

    it('should throw error when both environment variables are missing', () => {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL
      delete process.env.SUPABASE_SERVICE_ROLE_KEY

      expect(() => {
        createServiceClient()
      }).toThrow('Missing Supabase service role configuration')
    })

    it('should use custom environment variables', () => {
      const mockClient = { auth: {}, from: jest.fn() }
      mockCreateClient.mockReturnValue(mockClient)

      // Change environment variables
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://service.supabase.co'
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'custom-service-key'

      createServiceClient()

      expect(mockCreateClient).toHaveBeenCalledWith(
        'https://service.supabase.co',
        'custom-service-key',
        expect.objectContaining({
          auth: {
            autoRefreshToken: false,
            persistSession: false
          }
        })
      )
    })

    it('should configure auth options correctly', () => {
      const mockClient = { auth: {}, from: jest.fn() }
      mockCreateClient.mockReturnValue(mockClient)

      createServiceClient()

      const authConfig = mockCreateClient.mock.calls[0][2].auth
      expect(authConfig.autoRefreshToken).toBe(false)
      expect(authConfig.persistSession).toBe(false)
    })
  })

  describe('Integration Tests', () => {
    it('should create different types of clients without conflicts', async () => {
      const mockBrowserClient = { type: 'browser' }
      const mockServerClient = { type: 'server' }
      const mockServiceClient = { type: 'service' }

      mockCreateBrowserClient.mockReturnValue(mockBrowserClient)
      mockCreateServerClient.mockReturnValue(mockServerClient)
      mockCreateClient.mockReturnValue(mockServiceClient)

      const browserClient = createBrowserClient()
      const serverClient = await createServerClient()
      const serviceClient = createServiceClient()

      expect(browserClient.type).toBe('browser')
      expect(serverClient.type).toBe('server')
      expect(serviceClient.type).toBe('service')

      // Verify different functions were called
      expect(mockCreateBrowserClient).toHaveBeenCalled()
      expect(mockCreateServerClient).toHaveBeenCalled()
      expect(mockCreateClient).toHaveBeenCalled()
    })

    it('should handle environment variable changes between client creations', () => {
      const mockClient1 = { version: 1 }
      const mockClient2 = { version: 2 }

      mockCreateBrowserClient
        .mockReturnValueOnce(mockClient1)
        .mockReturnValueOnce(mockClient2)

      // Create first client
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://first.supabase.co'
      const client1 = createBrowserClient()

      // Change environment and create second client
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://second.supabase.co'
      const client2 = createBrowserClient()

      expect(mockCreateBrowserClient).toHaveBeenNthCalledWith(1,
        'https://first.supabase.co',
        'test-anon-key'
      )
      expect(mockCreateBrowserClient).toHaveBeenNthCalledWith(2,
        'https://second.supabase.co',
        'test-anon-key'
      )
      expect(client1.version).toBe(1)
      expect(client2.version).toBe(2)
    })
  })
})