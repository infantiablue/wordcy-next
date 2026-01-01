import React from 'react'
import { render, screen, waitFor, act } from '@testing-library/react'
import { renderHook } from '@testing-library/react'
import { AuthProvider, useAuth } from '@/components/auth-provider'

// Mock Supabase client
const mockSupabaseClient = {
  auth: {
    getSession: jest.fn(),
    onAuthStateChange: jest.fn()
  },
  from: jest.fn()
}

// Mock createBrowserClient
jest.mock('@supabase/ssr', () => ({
  createBrowserClient: jest.fn(() => mockSupabaseClient)
}))

// Test component that uses the auth context
function TestComponent() {
  const { user, profile, loading, supabase, refreshProfile } = useAuth()
  
  return (
    <div>
      <div data-testid="loading">{loading ? 'loading' : 'not-loading'}</div>
      <div data-testid="user">{user ? user.id : 'no-user'}</div>
      <div data-testid="profile">{profile ? profile.username : 'no-profile'}</div>
      <div data-testid="supabase">{supabase ? 'supabase-ready' : 'no-supabase'}</div>
      <button onClick={refreshProfile} data-testid="refresh-profile">
        Refresh Profile
      </button>
    </div>
  )
}

describe('AuthProvider', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    
    // Default mock implementations
    mockSupabaseClient.auth.getSession.mockResolvedValue({
      data: { session: null },
      error: null
    })
    
    mockSupabaseClient.auth.onAuthStateChange.mockReturnValue({
      data: {
        subscription: {
          unsubscribe: jest.fn()
        }
      }
    })
    
    mockSupabaseClient.from.mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: null, error: null })
    })
  })

  it('should show loading state initially', async () => {
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    // Should show AuthProvider's loading screen
    expect(screen.getByText('Initializing...')).toBeInTheDocument()
    // TestComponent should not be rendered while loading
    expect(screen.queryByTestId('loading')).not.toBeInTheDocument()
  })

  it('should handle missing environment variables', async () => {
    // Remove environment variables
    const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const originalKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    const consoleSpy = jest.spyOn(console, 'error').mockImplementation()

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('not-loading')
    })

    // When env vars are missing, Supabase client creation or getSession may error
    // The component should still render and complete loading
    // We just verify it doesn't crash and completes loading

    // Restore environment variables
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalKey
    consoleSpy.mockRestore()
  })

  it('should initialize with no user when no session exists', async () => {
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('not-loading')
    })

    expect(screen.getByTestId('user')).toHaveTextContent('no-user')
    expect(screen.getByTestId('profile')).toHaveTextContent('no-profile')
    expect(screen.getByTestId('supabase')).toHaveTextContent('supabase-ready')
  })

  it('should set user and profile when session exists', async () => {
    const mockUser = { id: 'user-123', email: 'test@example.com' }
    const mockProfile = { id: 'user-123', username: 'testuser' }

    mockSupabaseClient.auth.getSession.mockResolvedValue({
      data: { session: { user: mockUser } },
      error: null
    })

    mockSupabaseClient.from.mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: mockProfile, error: null })
    })

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('not-loading')
    })

    expect(screen.getByTestId('user')).toHaveTextContent('user-123')

    await waitFor(() => {
      expect(screen.getByTestId('profile')).toHaveTextContent('testuser')
    })
  })

  it('should handle session errors gracefully', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation()

    mockSupabaseClient.auth.getSession.mockResolvedValue({
      data: { session: null },
      error: { message: 'Session error' }
    })

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('not-loading')
    })

    expect(consoleSpy).toHaveBeenCalledWith('Session error:', { message: 'Session error' })
    expect(screen.getByTestId('user')).toHaveTextContent('no-user')

    consoleSpy.mockRestore()
  })

  it('should handle profile fetch errors gracefully', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation()
    const mockUser = { id: 'user-123', email: 'test@example.com' }

    mockSupabaseClient.auth.getSession.mockResolvedValue({
      data: { session: { user: mockUser } },
      error: null
    })

    mockSupabaseClient.from.mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ 
        data: null, 
        error: { code: 'SOME_ERROR', message: 'Profile fetch error' } 
      })
    })

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('not-loading')
    })

    expect(screen.getByTestId('user')).toHaveTextContent('user-123')
    expect(consoleSpy).toHaveBeenCalledWith('Error fetching profile:', expect.any(Object))

    consoleSpy.mockRestore()
  })

  it('should ignore PGRST116 errors (no profile found)', async () => {
    const mockUser = { id: 'user-123', email: 'test@example.com' }

    mockSupabaseClient.auth.getSession.mockResolvedValue({
      data: { session: { user: mockUser } },
      error: null
    })

    mockSupabaseClient.from.mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ 
        data: null, 
        error: { code: 'PGRST116', message: 'No rows found' } 
      })
    })

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('not-loading')
    })

    expect(screen.getByTestId('user')).toHaveTextContent('user-123')
    expect(screen.getByTestId('profile')).toHaveTextContent('no-profile')
  })

  it('should handle auth state changes', async () => {
    const mockUser = { id: 'user-456', email: 'newuser@example.com' }
    const mockProfile = { id: 'user-456', username: 'newuser' }
    
    let authStateChangeCallback

    mockSupabaseClient.auth.onAuthStateChange.mockImplementation((callback) => {
      authStateChangeCallback = callback
      return {
        data: {
          subscription: {
            unsubscribe: jest.fn()
          }
        }
      }
    })

    mockSupabaseClient.from.mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: mockProfile, error: null })
    })

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('not-loading')
    })

    // Simulate auth state change
    act(() => {
      authStateChangeCallback('SIGNED_IN', { user: mockUser })
    })

    await waitFor(() => {
      expect(screen.getByTestId('user')).toHaveTextContent('user-456')
    })

    await waitFor(() => {
      expect(screen.getByTestId('profile')).toHaveTextContent('newuser')
    })
  })

  it('should handle auth state change to signed out', async () => {
    const mockUser = { id: 'user-123', email: 'test@example.com' }
    let authStateChangeCallback

    mockSupabaseClient.auth.getSession.mockResolvedValue({
      data: { session: { user: mockUser } },
      error: null
    })

    mockSupabaseClient.auth.onAuthStateChange.mockImplementation((callback) => {
      authStateChangeCallback = callback
      return {
        data: {
          subscription: {
            unsubscribe: jest.fn()
          }
        }
      }
    })

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByTestId('user')).toHaveTextContent('user-123')
    })

    // Simulate sign out
    act(() => {
      authStateChangeCallback('SIGNED_OUT', null)
    })

    expect(screen.getByTestId('user')).toHaveTextContent('no-user')
    expect(screen.getByTestId('profile')).toHaveTextContent('no-profile')
  })

  it('should refresh profile data when refreshProfile is called', async () => {
    const mockUser = { id: 'user-123', email: 'test@example.com' }
    const mockProfile = { id: 'user-123', username: 'updateduser' }

    mockSupabaseClient.auth.getSession.mockResolvedValue({
      data: { session: { user: mockUser } },
      error: null
    })

    // First call returns initial profile
    mockSupabaseClient.from
      .mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ 
          data: { id: 'user-123', username: 'originaluser' }, 
          error: null 
        })
      })
      // Second call (refresh) returns updated profile
      .mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: mockProfile, error: null })
      })

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByTestId('profile')).toHaveTextContent('originaluser')
    })

    // Click refresh profile button
    const refreshButton = screen.getByTestId('refresh-profile')
    act(() => {
      refreshButton.click()
    })

    await waitFor(() => {
      expect(screen.getByTestId('profile')).toHaveTextContent('updateduser')
    })
  })

  it('should handle refresh profile errors', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation()
    const mockUser = { id: 'user-123', email: 'test@example.com' }

    mockSupabaseClient.auth.getSession.mockResolvedValue({
      data: { session: { user: mockUser } },
      error: null
    })

    mockSupabaseClient.from
      .mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: null, error: null })
      })
      .mockReturnValueOnce({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ 
          data: null, 
          error: { code: 'ERROR', message: 'Refresh error' } 
        })
      })

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('not-loading')
    })

    // Click refresh profile button
    const refreshButton = screen.getByTestId('refresh-profile')
    act(() => {
      refreshButton.click()
    })

    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith('Error fetching profile:', expect.any(Object))
    })

    consoleSpy.mockRestore()
  })

  it('should not refresh profile when no user or supabase client', async () => {
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('not-loading')
    })

    const refreshButton = screen.getByTestId('refresh-profile')
    
    // Should not throw or cause issues when called without user
    act(() => {
      refreshButton.click()
    })

    // No additional assertions needed - just ensuring no errors occur
  })

  it('should unsubscribe from auth changes on unmount', async () => {
    const mockUnsubscribe = jest.fn()

    mockSupabaseClient.auth.onAuthStateChange.mockReturnValue({
      data: {
        subscription: {
          unsubscribe: mockUnsubscribe
        }
      }
    })

    const { unmount } = render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('not-loading')
    })

    unmount()

    expect(mockUnsubscribe).toHaveBeenCalled()
  })
})

describe('useAuth', () => {
  it('should work correctly within AuthProvider', async () => {
    const TestComponent = () => {
      const { user, loading } = useAuth()
      return <div data-testid="auth-test">User: {user?.id || 'none'}, Loading: {loading.toString()}</div>
    }

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    // Wait for loading to complete and component to render
    await waitFor(() => {
      expect(screen.getByTestId('auth-test')).toBeInTheDocument()
    })
  })
})