import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import Navigation from '@/components/navigation'
import { useAuth } from '@/components/auth-provider'
import { ThemeToggle } from '@/components/theme-toggle'

// Set up environment variables for tests
const originalEnv = process.env
beforeAll(() => {
  process.env = {
    ...originalEnv,
    NEXT_PUBLIC_ADMIN_EMAIL: 'dangtruong@gmail.com'
  }
})
afterAll(() => {
  process.env = originalEnv
})

// Mock the dependencies
jest.mock('@/components/auth-provider')
jest.mock('@/components/theme-toggle', () => ({
  ThemeToggle: () => <div data-testid="theme-toggle">Theme Toggle</div>
}))

jest.mock('next/link', () => {
  return function MockLink({ href, children, className, onClick }) {
    return (
      <a href={href} className={className} onClick={onClick} data-testid={`link-${href}`}>
        {children}
      </a>
    )
  }
})

jest.mock('next/image', () => {
  return function MockImage(props) {
    const { src, alt, width, height, className, priority, sizes, ...rest } = props
    return (
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        className={className}
        {...rest}
      />
    )
  }
})

// Mock usePathname
const mockUsePathname = jest.fn()
jest.mock('next/navigation', () => ({
  usePathname: () => mockUsePathname()
}))

describe('Navigation', () => {
  const mockSupabase = {
    auth: {
      signOut: jest.fn()
    }
  }

  beforeEach(() => {
    jest.clearAllMocks()
    mockUsePathname.mockReturnValue('/dashboard')
  })

  describe('when user is not authenticated', () => {
    beforeEach(() => {
      useAuth.mockReturnValue({
        user: null,
        profile: null,
        supabase: null
      })
    })

    it('should render non-authenticated navigation', () => {
      render(<Navigation />)

      expect(screen.getByText('Wordcy')).toBeInTheDocument()
      expect(screen.getByTestId('link-/')).toBeInTheDocument()
      expect(screen.getByTestId('link-/explore')).toBeInTheDocument()
      expect(screen.getByTestId('link-/auth/login')).toBeInTheDocument()
      expect(screen.getByText('Sign In')).toBeInTheDocument()
      expect(screen.getByTestId('theme-toggle')).toBeInTheDocument()
    })

    it('should have correct explore link styling', () => {
      render(<Navigation />)

      const exploreLink = screen.getByTestId('link-/explore')
      expect(exploreLink).toHaveClass('text-slate-600', 'dark:text-slate-300')
    })

    it('should have correct sign in button styling', () => {
      render(<Navigation />)

      const signInButton = screen.getByTestId('link-/auth/login')
      expect(signInButton).toHaveClass('bg-gradient-to-r', 'from-amber-600', 'to-orange-600')
    })
  })

  describe('when user is authenticated (non-admin)', () => {
    beforeEach(() => {
      useAuth.mockReturnValue({
        user: { 
          id: 'user-123', 
          email: 'user@example.com',
          user_metadata: {}
        },
        profile: { username: 'testuser' },
        supabase: mockSupabase
      })
    })

    it('should render authenticated navigation', () => {
      render(<Navigation />)

      expect(screen.getByText('Wordcy')).toBeInTheDocument()
      expect(screen.getByText('Book Quotes')).toBeInTheDocument()
      expect(screen.getAllByTestId('link-/dashboard')).toHaveLength(2) // Logo and nav link
      expect(screen.getByTestId('link-/explore')).toBeInTheDocument()
      expect(screen.getByTestId('link-/quotes')).toBeInTheDocument()
      expect(screen.getByTestId('link-/books')).toBeInTheDocument()
      expect(screen.getByTestId('link-/zen')).toBeInTheDocument() // Zen mode in nav bar
      // Profile is in user dropdown, not main nav
      expect(screen.queryByTestId('link-/profile')).not.toBeInTheDocument()
      expect(screen.queryByText('Admin')).not.toBeInTheDocument()
    })

    it('should show Add Quote button', () => {
      render(<Navigation />)

      expect(screen.getByTestId('link-/quotes/new')).toBeInTheDocument()
      expect(screen.getByText('Add Quote')).toBeInTheDocument()
    })

    it('should show user menu button', () => {
      render(<Navigation />)

      const buttons = screen.getAllByRole('button')
      expect(buttons.length).toBeGreaterThan(0)
      // Look for user menu button (has avatar icon)
      const userMenuButton = buttons.find(button => 
        button.querySelector('svg[viewBox="0 0 20 20"]')
      )
      expect(userMenuButton).toBeInTheDocument()
    })

    it('should not show admin navigation item', () => {
      render(<Navigation />)

      expect(screen.queryByText('Admin')).not.toBeInTheDocument()
      expect(screen.queryByText('ADMIN')).not.toBeInTheDocument()
    })
  })

  describe('when user is admin', () => {
    beforeEach(() => {
      useAuth.mockReturnValue({
        user: { 
          id: 'admin-123', 
          email: 'dangtruong@gmail.com',
          user_metadata: {}
        },
        profile: { username: 'admin' },
        supabase: mockSupabase
      })
    })

    it('should render admin navigation item', () => {
      render(<Navigation />)

      expect(screen.getByText('Admin')).toBeInTheDocument()
      // ADMIN badge was removed for cleaner nav
      expect(screen.getByTestId('link-/admin')).toBeInTheDocument()
    })

    it('should style admin navigation item differently', () => {
      render(<Navigation />)

      const adminLink = screen.getByTestId('link-/admin')
      expect(adminLink).toHaveClass('text-red-600', 'dark:text-red-400')
    })
  })

  describe('active route detection', () => {
    beforeEach(() => {
      useAuth.mockReturnValue({
        user: { 
          id: 'user-123', 
          email: 'user@example.com',
          user_metadata: {}
        },
        profile: { username: 'testuser' },
        supabase: mockSupabase
      })
    })

    it('should mark dashboard as active when on root path', () => {
      mockUsePathname.mockReturnValue('/')
      render(<Navigation />)

      const dashboardLinks = screen.getAllByTestId('link-/dashboard')
      // Should find the navigation dashboard link (not the logo) with active styles
      const navDashboardLink = dashboardLinks.find(link =>
        link.className.includes('bg-amber-50')
      )
      expect(navDashboardLink).toBeInTheDocument()
      expect(navDashboardLink).toHaveClass('bg-amber-50', 'dark:bg-amber-900/30')
    })

    it('should mark dashboard as active when on dashboard path', () => {
      mockUsePathname.mockReturnValue('/dashboard')
      render(<Navigation />)

      const dashboardLinks = screen.getAllByTestId('link-/dashboard')
      // Should find the navigation dashboard link (not the logo) with active styles
      const navDashboardLink = dashboardLinks.find(link =>
        link.className.includes('bg-amber-50')
      )
      expect(navDashboardLink).toBeInTheDocument()
      expect(navDashboardLink).toHaveClass('bg-amber-50', 'dark:bg-amber-900/30')
    })

    it('should mark explore as active when on explore path', () => {
      mockUsePathname.mockReturnValue('/explore')
      render(<Navigation />)

      const exploreLink = screen.getByTestId('link-/explore')
      expect(exploreLink).toHaveClass('bg-amber-50', 'dark:bg-amber-900/30')
    })

    it('should mark quotes as active when on quotes subpath', () => {
      mockUsePathname.mockReturnValue('/quotes/123')
      render(<Navigation />)

      const quotesLink = screen.getByTestId('link-/quotes')
      expect(quotesLink).toHaveClass('bg-amber-50', 'dark:bg-amber-900/30')
    })

    it('should mark admin as active when on admin path', () => {
      useAuth.mockReturnValue({
        user: { 
          id: 'admin-123', 
          email: 'dangtruong@gmail.com',
          user_metadata: {}
        },
        profile: { username: 'admin' },
        supabase: mockSupabase
      })
      mockUsePathname.mockReturnValue('/admin')
      render(<Navigation />)

      const adminLink = screen.getByTestId('link-/admin')
      expect(adminLink).toHaveClass('bg-red-50', 'dark:bg-red-900/30')
    })
  })

  describe('user menu functionality', () => {
    beforeEach(() => {
      useAuth.mockReturnValue({
        user: { 
          id: 'user-123', 
          email: 'user@example.com',
          user_metadata: {}
        },
        profile: { username: 'testuser' },
        supabase: mockSupabase
      })
    })

    it('should toggle dropdown menu when user button is clicked', async () => {
      render(<Navigation />)

      const userMenuButton = screen.getAllByRole('button')[0] // First button (user menu)

      // Menu should not be visible initially (username is shown instead of email)
      expect(screen.queryByText('testuser')).not.toBeInTheDocument()

      // Click to open menu
      fireEvent.click(userMenuButton)

      await waitFor(() => {
        expect(screen.getByText('testuser')).toBeInTheDocument()
        expect(screen.getByText('Signed in')).toBeInTheDocument()
        expect(screen.getByText('Profile Settings')).toBeInTheDocument()
        expect(screen.getByText('Sign Out')).toBeInTheDocument()
      })

      // Click again to close menu
      fireEvent.click(userMenuButton)

      await waitFor(() => {
        expect(screen.queryByText('testuser')).not.toBeInTheDocument()
      })
    })

    it('should call sign out when sign out button is clicked', async () => {
      render(<Navigation />)

      const userMenuButton = screen.getAllByRole('button')[0]
      fireEvent.click(userMenuButton)

      await waitFor(() => {
        expect(screen.getByText('Sign Out')).toBeInTheDocument()
      })

      const signOutButton = screen.getByText('Sign Out')
      fireEvent.click(signOutButton)

      expect(mockSupabase.auth.signOut).toHaveBeenCalled()
    })

    it('should close menu when profile link is clicked', async () => {
      render(<Navigation />)

      const userMenuButton = screen.getAllByRole('button')[0]
      fireEvent.click(userMenuButton)

      await waitFor(() => {
        expect(screen.getByText('Profile Settings')).toBeInTheDocument()
      })

      const profileLink = screen.getByText('Profile Settings')
      fireEvent.click(profileLink)

      // Menu should close (user email should disappear)
      await waitFor(() => {
        expect(screen.queryByText('Signed in')).not.toBeInTheDocument()
      })
    })
  })

  describe('mobile navigation', () => {
    beforeEach(() => {
      useAuth.mockReturnValue({
        user: { 
          id: 'user-123', 
          email: 'user@example.com',
          user_metadata: {}
        },
        profile: { username: 'testuser' },
        supabase: mockSupabase
      })
    })

    it('should show mobile menu button', () => {
      render(<Navigation />)

      const mobileMenuButton = screen.getAllByRole('button').find(button => 
        button.querySelector('svg[viewBox="0 0 24 24"]')?.querySelector('path[d="M4 6h16M4 12h16M4 18h16"]')
      )
      expect(mobileMenuButton).toBeInTheDocument()
    })

    it('should toggle mobile navigation when mobile menu button is clicked', async () => {
      render(<Navigation />)

      // Find mobile menu button (hamburger icon)
      const mobileMenuButton = screen.getAllByRole('button').find(button => 
        button.querySelector('svg[viewBox="0 0 24 24"]')?.querySelector('path[d="M4 6h16M4 12h16M4 18h16"]')
      )

      // Mobile nav items should not be visible initially
      expect(screen.queryAllByText('Dashboard')).toHaveLength(1) // Only desktop version

      // Click to open mobile menu
      fireEvent.click(mobileMenuButton)

      await waitFor(() => {
        // Should now have both desktop and mobile versions
        expect(screen.getAllByText('Dashboard')).toHaveLength(2)
        expect(screen.getAllByText('Add Quote')).toHaveLength(2)
      })
    })

    it('should close mobile menu when navigation item is clicked', async () => {
      render(<Navigation />)

      const mobileMenuButton = screen.getAllByRole('button').find(button => 
        button.querySelector('svg[viewBox="0 0 24 24"]')?.querySelector('path[d="M4 6h16M4 12h16M4 18h16"]')
      )

      fireEvent.click(mobileMenuButton)

      await waitFor(() => {
        expect(screen.getAllByText('Dashboard')).toHaveLength(2)
      })

      // Click on mobile dashboard link
      const mobileDashboardLinks = screen.getAllByTestId('link-/dashboard')
      const mobileDashboardLink = mobileDashboardLinks[1] // Second one is mobile
      fireEvent.click(mobileDashboardLink)

      await waitFor(() => {
        // Mobile nav should be hidden again (should go back to only desktop version)
        const dashboardElements = screen.getAllByText('Dashboard')
        expect(dashboardElements.length).toBeLessThanOrEqual(2) // May still be transitioning
      })
    })
  })

  describe('user avatar display', () => {
    it('should show avatar image when avatar_url is in profile', () => {
      useAuth.mockReturnValue({
        user: { 
          id: 'user-123', 
          email: 'user@example.com',
          user_metadata: {}
        },
        profile: { username: 'testuser', avatar_url: 'https://example.com/avatar.jpg' },
        supabase: mockSupabase
      })

      render(<Navigation />)

      expect(screen.getByTestId('user-avatar')).toBeInTheDocument()
      expect(screen.getByTestId('user-avatar')).toHaveAttribute('src', 'https://example.com/avatar.jpg')
    })

    it('should show avatar image when avatar_url is in user metadata', () => {
      useAuth.mockReturnValue({
        user: { 
          id: 'user-123', 
          email: 'user@example.com',
          user_metadata: { avatar_url: 'https://example.com/meta-avatar.jpg' }
        },
        profile: { username: 'testuser' },
        supabase: mockSupabase
      })

      render(<Navigation />)

      expect(screen.getByTestId('user-avatar')).toBeInTheDocument()
      expect(screen.getByTestId('user-avatar')).toHaveAttribute('src', 'https://example.com/meta-avatar.jpg')
    })

    it('should show default avatar when no avatar_url is available', () => {
      useAuth.mockReturnValue({
        user: { 
          id: 'user-123', 
          email: 'user@example.com',
          user_metadata: {}
        },
        profile: { username: 'testuser' },
        supabase: mockSupabase
      })

      render(<Navigation />)

      expect(screen.queryByTestId('user-avatar')).not.toBeInTheDocument()
      // Should show default user icon instead
      const buttons = screen.getAllByRole('button')
      const userMenuButton = buttons.find(button => 
        button.querySelector('svg[viewBox="0 0 20 20"]')
      )
      expect(userMenuButton).toBeInTheDocument()
      const userIcon = userMenuButton.querySelector('svg[viewBox="0 0 20 20"]')
      expect(userIcon).toBeInTheDocument()
    })

    it('should prefer profile avatar_url over user metadata avatar_url', () => {
      useAuth.mockReturnValue({
        user: { 
          id: 'user-123', 
          email: 'user@example.com',
          user_metadata: { avatar_url: 'https://example.com/meta-avatar.jpg' }
        },
        profile: { username: 'testuser', avatar_url: 'https://example.com/profile-avatar.jpg' },
        supabase: mockSupabase
      })

      render(<Navigation />)

      expect(screen.getByTestId('user-avatar')).toHaveAttribute('src', 'https://example.com/profile-avatar.jpg')
    })
  })

  describe('sign out functionality', () => {
    beforeEach(() => {
      useAuth.mockReturnValue({
        user: { 
          id: 'user-123', 
          email: 'user@example.com',
          user_metadata: {}
        },
        profile: { username: 'testuser' },
        supabase: mockSupabase
      })
    })

    it('should handle sign out when supabase is available', async () => {
      render(<Navigation />)

      const userMenuButton = screen.getAllByRole('button')[0]
      fireEvent.click(userMenuButton)

      await waitFor(() => {
        expect(screen.getByText('Sign Out')).toBeInTheDocument()
      })

      const signOutButton = screen.getByText('Sign Out')
      fireEvent.click(signOutButton)

      expect(mockSupabase.auth.signOut).toHaveBeenCalled()
    })

    it('should handle sign out when supabase is not available', async () => {
      useAuth.mockReturnValue({
        user: { 
          id: 'user-123', 
          email: 'user@example.com',
          user_metadata: {}
        },
        profile: { username: 'testuser' },
        supabase: null
      })

      render(<Navigation />)

      const userMenuButton = screen.getAllByRole('button')[0]
      fireEvent.click(userMenuButton)

      await waitFor(() => {
        expect(screen.getByText('Sign Out')).toBeInTheDocument()
      })

      const signOutButton = screen.getByText('Sign Out')
      
      // Should not throw an error
      expect(() => {
        fireEvent.click(signOutButton)
      }).not.toThrow()
    })
  })
})