import React from 'react'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { ToastProvider, useToast } from '@/components/toast-provider'

// Mock timers
jest.useFakeTimers()

// Test component that uses the toast hook
function TestToastComponent({ onMount }) {
  const { showSuccess, showError, dismissMessage } = useToast()

  React.useEffect(() => {
    if (onMount) onMount({ showSuccess, showError, dismissMessage })
  }, [onMount, showSuccess, showError, dismissMessage])

  return (
    <div>
      <button data-testid="show-success" onClick={() => showSuccess('Success message')}>
        Show Success
      </button>
      <button data-testid="show-error" onClick={() => showError('Error message')}>
        Show Error
      </button>
      <button data-testid="dismiss" onClick={() => dismissMessage()}>
        Dismiss
      </button>
    </div>
  )
}

function renderWithProvider(ui) {
  return render(
    <ToastProvider>
      {ui}
    </ToastProvider>
  )
}

describe('useToast', () => {
  afterEach(() => {
    jest.clearAllTimers()
    jest.clearAllMocks()
  })

  afterAll(() => {
    jest.useRealTimers()
  })

  describe('hook functionality', () => {
    it('should return required functions', () => {
      let hookResult = null

      renderWithProvider(
        <TestToastComponent onMount={(result) => { hookResult = result }} />
      )

      expect(hookResult.showSuccess).toBeInstanceOf(Function)
      expect(hookResult.showError).toBeInstanceOf(Function)
      expect(hookResult.dismissMessage).toBeInstanceOf(Function)
    })

    it('should throw error when used outside provider', () => {
      // Suppress console.error for this test
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {})

      expect(() => {
        render(<TestToastComponent />)
      }).toThrow('useToast must be used within a ToastProvider')

      consoleSpy.mockRestore()
    })

    it('should show success message', () => {
      renderWithProvider(<TestToastComponent />)

      act(() => {
        fireEvent.click(screen.getByTestId('show-success'))
      })

      expect(screen.getByText('Success message')).toBeInTheDocument()
      expect(document.querySelector('.bg-green-500')).toBeInTheDocument()
    })

    it('should show error message', () => {
      renderWithProvider(<TestToastComponent />)

      act(() => {
        fireEvent.click(screen.getByTestId('show-error'))
      })

      expect(screen.getByText('Error message')).toBeInTheDocument()
      expect(document.querySelector('.bg-red-500')).toBeInTheDocument()
    })

    it('should initially not show any toast', () => {
      renderWithProvider(<TestToastComponent />)

      // Toast container should not have any toast message initially
      expect(document.querySelector('.fixed.bottom-4')).toBeNull()
    })
  })

  describe('ToastContainer component', () => {
    it('should render success toast with correct styling', () => {
      renderWithProvider(<TestToastComponent />)

      act(() => {
        fireEvent.click(screen.getByTestId('show-success'))
      })

      const toast = screen.getByText('Success message')
      expect(toast).toBeInTheDocument()

      const toastContainer = toast.closest('.bg-green-500')
      expect(toastContainer).toHaveClass('bg-green-500', 'border-green-400', 'text-white')
    })

    it('should render error toast with correct styling', () => {
      renderWithProvider(<TestToastComponent />)

      act(() => {
        fireEvent.click(screen.getByTestId('show-error'))
      })

      const toast = screen.getByText('Error message')
      expect(toast).toBeInTheDocument()

      const toastContainer = toast.closest('.bg-red-500')
      expect(toastContainer).toHaveClass('bg-red-500', 'border-red-400', 'text-white')
    })

    it('should show success icon for success messages', () => {
      renderWithProvider(<TestToastComponent />)

      act(() => {
        fireEvent.click(screen.getByTestId('show-success'))
      })

      // Check for success icon (circle with checkmark)
      const successIcon = document.querySelector('svg[fill="currentColor"]')
      expect(successIcon).toBeInTheDocument()
      expect(successIcon.querySelector('path')).toHaveAttribute('fill-rule', 'evenodd')
    })

    it('should show error icon for error messages', () => {
      renderWithProvider(<TestToastComponent />)

      act(() => {
        fireEvent.click(screen.getByTestId('show-error'))
      })

      // Check for error icon (circle with X)
      const errorIcon = document.querySelector('svg[fill="currentColor"]')
      expect(errorIcon).toBeInTheDocument()
      expect(errorIcon.querySelector('path')).toHaveAttribute('fill-rule', 'evenodd')
    })

    it('should include dismiss button', () => {
      renderWithProvider(<TestToastComponent />)

      act(() => {
        fireEvent.click(screen.getByTestId('show-success'))
      })

      // Find dismiss button (the X button in the toast, not the test buttons)
      const dismissButtons = screen.getAllByRole('button')
      const toastDismissButton = dismissButtons.find(btn =>
        btn.closest('.bg-green-500') !== null
      )
      expect(toastDismissButton).toBeInTheDocument()
      expect(toastDismissButton).toHaveClass('text-white/80', 'hover:text-white')
    })

    it('should apply correct visibility classes when visible', () => {
      renderWithProvider(<TestToastComponent />)

      act(() => {
        fireEvent.click(screen.getByTestId('show-success'))
      })

      const toastWrapper = document.querySelector('.fixed.bottom-4')
      expect(toastWrapper).toHaveClass('translate-y-0', 'opacity-100')
    })
  })

  describe('auto-hide functionality', () => {
    it('should auto-hide message after 5 seconds', async () => {
      renderWithProvider(<TestToastComponent />)

      act(() => {
        fireEvent.click(screen.getByTestId('show-success'))
      })

      // Message should be visible initially
      expect(screen.getByText('Success message')).toBeInTheDocument()

      // Fast-forward 5 seconds to trigger auto-hide
      act(() => {
        jest.advanceTimersByTime(5000)
      })

      // Message should start hiding (opacity-0 class)
      const toastWrapper = document.querySelector('.fixed.bottom-4')
      expect(toastWrapper).toHaveClass('translate-y-full', 'opacity-0')

      // Fast-forward another 300ms for exit animation
      act(() => {
        jest.advanceTimersByTime(300)
      })

      // Message should be completely gone
      expect(screen.queryByText('Success message')).not.toBeInTheDocument()
    })
  })

  describe('manual dismiss functionality', () => {
    it('should dismiss message when dismiss button is clicked', () => {
      renderWithProvider(<TestToastComponent />)

      act(() => {
        fireEvent.click(screen.getByTestId('show-success'))
      })

      // Message should be visible
      expect(screen.getByText('Success message')).toBeInTheDocument()

      // Find and click dismiss button in toast
      const dismissButtons = screen.getAllByRole('button')
      const toastDismissButton = dismissButtons.find(btn =>
        btn.closest('.bg-green-500') !== null
      )

      act(() => {
        fireEvent.click(toastDismissButton)
      })

      // Message should start hiding
      const toastWrapper = document.querySelector('.fixed.bottom-4')
      expect(toastWrapper).toHaveClass('translate-y-full', 'opacity-0')

      // Fast-forward exit animation
      act(() => {
        jest.advanceTimersByTime(300)
      })

      // Message should be gone
      expect(screen.queryByText('Success message')).not.toBeInTheDocument()
    })

    it('should dismiss message when dismissMessage function is called', () => {
      renderWithProvider(<TestToastComponent />)

      act(() => {
        fireEvent.click(screen.getByTestId('show-success'))
      })

      // Message should be visible
      expect(screen.getByText('Success message')).toBeInTheDocument()

      // Call dismissMessage via test button
      act(() => {
        fireEvent.click(screen.getByTestId('dismiss'))
      })

      // Message should start hiding
      const toastWrapper = document.querySelector('.fixed.bottom-4')
      expect(toastWrapper).toHaveClass('translate-y-full', 'opacity-0')

      // Fast-forward exit animation
      act(() => {
        jest.advanceTimersByTime(300)
      })

      // Message should be gone
      expect(screen.queryByText('Success message')).not.toBeInTheDocument()
    })
  })

  describe('message replacement', () => {
    it('should replace existing message with new message', () => {
      renderWithProvider(<TestToastComponent />)

      act(() => {
        fireEvent.click(screen.getByTestId('show-success'))
      })

      expect(screen.getByText('Success message')).toBeInTheDocument()

      // Show error message
      act(() => {
        fireEvent.click(screen.getByTestId('show-error'))
      })

      // Should show new message
      expect(screen.getByText('Error message')).toBeInTheDocument()
      expect(screen.queryByText('Success message')).not.toBeInTheDocument()

      // Should have error styling
      expect(document.querySelector('.bg-red-500')).toBeInTheDocument()
    })

    it('should handle rapid message changes', () => {
      renderWithProvider(<TestToastComponent />)

      act(() => {
        fireEvent.click(screen.getByTestId('show-success'))
      })

      expect(screen.getByText('Success message')).toBeInTheDocument()

      // Show error message
      act(() => {
        fireEvent.click(screen.getByTestId('show-error'))
      })

      // Should show new message
      expect(screen.getByText('Error message')).toBeInTheDocument()
      expect(screen.queryByText('Success message')).not.toBeInTheDocument()
      expect(document.querySelector('.bg-red-500')).toBeInTheDocument()
    })
  })

  describe('edge cases', () => {
    it('should handle empty message text', () => {
      let hookResult = null

      renderWithProvider(
        <TestToastComponent onMount={(result) => { hookResult = result }} />
      )

      act(() => {
        hookResult.showSuccess('')
      })

      // Should not render toast for empty message
      expect(document.querySelector('.fixed.bottom-4')).toBeNull()
    })

    it('should handle long message text', () => {
      let hookResult = null
      const longMessage = 'This is a very long message that should be handled gracefully by the toast component with proper text wrapping and styling'

      renderWithProvider(
        <TestToastComponent onMount={(result) => { hookResult = result }} />
      )

      act(() => {
        hookResult.showSuccess(longMessage)
      })

      expect(screen.getByText(longMessage)).toBeInTheDocument()

      // Should have break-words class for proper text wrapping
      const messageElement = screen.getByText(longMessage)
      expect(messageElement).toHaveClass('break-words')
    })

    it('should handle multiple dismiss calls', () => {
      let hookResult = null

      renderWithProvider(
        <TestToastComponent onMount={(result) => { hookResult = result }} />
      )

      act(() => {
        hookResult.showSuccess('Multiple dismiss test')
      })

      expect(screen.getByText('Multiple dismiss test')).toBeInTheDocument()

      // Call dismiss multiple times - should not throw errors
      expect(() => {
        act(() => {
          hookResult.dismissMessage()
          hookResult.dismissMessage()
          hookResult.dismissMessage()
        })
      }).not.toThrow()
    })
  })
})
