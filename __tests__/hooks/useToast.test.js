import React from 'react'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { renderHook } from '@testing-library/react'
import { useToast } from '@/hooks/useToast'

// Mock timers
jest.useFakeTimers()

describe('useToast', () => {
  afterEach(() => {
    jest.clearAllTimers()
    jest.clearAllMocks()
  })

  afterAll(() => {
    jest.useRealTimers()
  })

  describe('hook functionality', () => {
    it('should return required functions and component', () => {
      const { result } = renderHook(() => useToast())

      expect(result.current.showSuccess).toBeInstanceOf(Function)
      expect(result.current.showError).toBeInstanceOf(Function)
      expect(result.current.dismissMessage).toBeInstanceOf(Function)
      expect(result.current.ToastContainer).toBeInstanceOf(Function)
    })

    it('should show success message', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showSuccess('Success message')
      })

      const ToastContainer = result.current.ToastContainer
      const { container } = render(<ToastContainer />)

      expect(screen.getByText('Success message')).toBeInTheDocument()
      expect(container.querySelector('.bg-green-500')).toBeInTheDocument()
    })

    it('should show error message', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showError('Error message')
      })

      const ToastContainer = result.current.ToastContainer
      render(<ToastContainer />)

      expect(screen.getByText('Error message')).toBeInTheDocument()
      expect(document.querySelector('.bg-red-500')).toBeInTheDocument()
    })

    it('should initially not show any toast', () => {
      const { result } = renderHook(() => useToast())
      const ToastContainer = result.current.ToastContainer
      const { container } = render(<ToastContainer />)

      expect(container.firstChild).toBeNull()
    })
  })

  describe('ToastContainer component', () => {
    it('should render success toast with correct styling', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showSuccess('Test success')
      })

      const ToastContainer = result.current.ToastContainer
      render(<ToastContainer />)

      const toast = screen.getByText('Test success')
      expect(toast).toBeInTheDocument()

      const toastContainer = toast.closest('.bg-green-500')
      expect(toastContainer).toHaveClass('bg-green-500', 'border-green-400', 'text-white')
    })

    it('should render error toast with correct styling', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showError('Test error')
      })

      const ToastContainer = result.current.ToastContainer
      render(<ToastContainer />)

      const toast = screen.getByText('Test error')
      expect(toast).toBeInTheDocument()

      const toastContainer = toast.closest('.bg-red-500')
      expect(toastContainer).toHaveClass('bg-red-500', 'border-red-400', 'text-white')
    })

    it('should show success icon for success messages', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showSuccess('Success with icon')
      })

      const ToastContainer = result.current.ToastContainer
      render(<ToastContainer />)

      // Check for success icon (circle with checkmark)
      const successIcon = document.querySelector('svg[fill="currentColor"]')
      expect(successIcon).toBeInTheDocument()
      expect(successIcon.querySelector('path')).toHaveAttribute('fill-rule', 'evenodd')
    })

    it('should show error icon for error messages', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showError('Error with icon')
      })

      const ToastContainer = result.current.ToastContainer
      render(<ToastContainer />)

      // Check for error icon (circle with X)
      const errorIcon = document.querySelector('svg[fill="currentColor"]')
      expect(errorIcon).toBeInTheDocument()
      expect(errorIcon.querySelector('path')).toHaveAttribute('fill-rule', 'evenodd')
    })

    it('should include dismiss button', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showSuccess('Dismissible message')
      })

      const ToastContainer = result.current.ToastContainer
      render(<ToastContainer />)

      const dismissButton = screen.getByRole('button')
      expect(dismissButton).toBeInTheDocument()
      expect(dismissButton).toHaveClass('text-white/80', 'hover:text-white')
    })

    it('should apply correct visibility classes when visible', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showSuccess('Visible message')
      })

      const ToastContainer = result.current.ToastContainer
      render(<ToastContainer />)

      const toastWrapper = document.querySelector('.fixed.bottom-4')
      expect(toastWrapper).toHaveClass('translate-y-0', 'opacity-100')
    })
  })

  describe('auto-hide functionality', () => {
    it('should auto-hide message after 5 seconds', async () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showSuccess('Auto-hide message')
      })

      const ToastContainer = result.current.ToastContainer
      const { rerender } = render(<ToastContainer />)

      // Message should be visible initially
      expect(screen.getByText('Auto-hide message')).toBeInTheDocument()

      // Fast-forward 5 seconds to trigger auto-hide
      act(() => {
        jest.advanceTimersByTime(5000)
      })

      // Need to get the updated component after state change
      const UpdatedToastContainer = result.current.ToastContainer
      rerender(<UpdatedToastContainer />)

      // Message should start hiding (opacity-0 class)
      const toastWrapper = document.querySelector('.fixed.bottom-4')
      expect(toastWrapper).toHaveClass('translate-y-full', 'opacity-0')

      // Fast-forward another 300ms for exit animation
      act(() => {
        jest.advanceTimersByTime(300)
      })

      const FinalToastContainer = result.current.ToastContainer
      rerender(<FinalToastContainer />)

      // Message should be completely gone
      expect(screen.queryByText('Auto-hide message')).not.toBeInTheDocument()
    })
  })

  describe('manual dismiss functionality', () => {
    it('should dismiss message when dismiss button is clicked', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showSuccess('Dismissible message')
      })

      const ToastContainer = result.current.ToastContainer
      const { rerender } = render(<ToastContainer />)

      // Message should be visible
      expect(screen.getByText('Dismissible message')).toBeInTheDocument()

      // Click dismiss button
      const dismissButton = screen.getByRole('button')
      act(() => {
        fireEvent.click(dismissButton)
      })

      const UpdatedToastContainer = result.current.ToastContainer
      rerender(<UpdatedToastContainer />)

      // Message should start hiding
      const toastWrapper = document.querySelector('.fixed.bottom-4')
      expect(toastWrapper).toHaveClass('translate-y-full', 'opacity-0')

      // Fast-forward exit animation
      act(() => {
        jest.advanceTimersByTime(300)
      })

      const FinalToastContainer = result.current.ToastContainer
      rerender(<FinalToastContainer />)

      // Message should be gone
      expect(screen.queryByText('Dismissible message')).not.toBeInTheDocument()
    })

    it('should dismiss message when dismissMessage function is called', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showSuccess('Programmatic dismiss')
      })

      const ToastContainer = result.current.ToastContainer
      const { rerender } = render(<ToastContainer />)

      // Message should be visible
      expect(screen.getByText('Programmatic dismiss')).toBeInTheDocument()

      // Call dismissMessage function
      act(() => {
        result.current.dismissMessage()
      })

      const UpdatedToastContainer = result.current.ToastContainer
      rerender(<UpdatedToastContainer />)

      // Message should start hiding
      const toastWrapper = document.querySelector('.fixed.bottom-4')
      expect(toastWrapper).toHaveClass('translate-y-full', 'opacity-0')

      // Fast-forward exit animation
      act(() => {
        jest.advanceTimersByTime(300)
      })

      const FinalToastContainer = result.current.ToastContainer
      rerender(<FinalToastContainer />)

      // Message should be gone
      expect(screen.queryByText('Programmatic dismiss')).not.toBeInTheDocument()
    })
  })

  describe('message replacement', () => {
    it('should replace existing message with new message', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showSuccess('First message')
      })

      const ToastContainer = result.current.ToastContainer
      const { rerender } = render(<ToastContainer />)

      expect(screen.getByText('First message')).toBeInTheDocument()

      // Show new message
      act(() => {
        result.current.showError('Second message')
      })

      const UpdatedToastContainer = result.current.ToastContainer
      rerender(<UpdatedToastContainer />)

      // Should show new message
      expect(screen.getByText('Second message')).toBeInTheDocument()
      expect(screen.queryByText('First message')).not.toBeInTheDocument()

      // Should have error styling
      expect(document.querySelector('.bg-red-500')).toBeInTheDocument()
    })

    it('should handle rapid message changes', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showSuccess('Message 1')
      })

      const ToastContainer1 = result.current.ToastContainer
      const { rerender } = render(<ToastContainer1 />)

      expect(screen.getByText('Message 1')).toBeInTheDocument()

      // Show new message
      act(() => {
        result.current.showError('Message 2')
      })

      const ToastContainer2 = result.current.ToastContainer
      rerender(<ToastContainer2 />)

      // Should show new message
      expect(screen.getByText('Message 2')).toBeInTheDocument()
      expect(screen.queryByText('Message 1')).not.toBeInTheDocument()
      expect(document.querySelector('.bg-red-500')).toBeInTheDocument()
    })
  })

  describe('edge cases', () => {
    it('should handle empty message text', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showSuccess('')
      })

      const ToastContainer = result.current.ToastContainer
      const { container } = render(<ToastContainer />)

      // Should not render anything for empty message
      expect(container.firstChild).toBeNull()
    })

    it('should handle long message text', () => {
      const { result } = renderHook(() => useToast())
      const longMessage = 'This is a very long message that should be handled gracefully by the toast component with proper text wrapping and styling'

      act(() => {
        result.current.showSuccess(longMessage)
      })

      const ToastContainer = result.current.ToastContainer
      render(<ToastContainer />)

      expect(screen.getByText(longMessage)).toBeInTheDocument()
      
      // Should have break-words class for proper text wrapping
      const messageElement = screen.getByText(longMessage)
      expect(messageElement).toHaveClass('break-words')
    })

    it('should handle multiple dismiss calls', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showSuccess('Multiple dismiss test')
      })

      const ToastContainer = result.current.ToastContainer
      const { rerender } = render(<ToastContainer />)

      expect(screen.getByText('Multiple dismiss test')).toBeInTheDocument()

      // Call dismiss multiple times - should not throw errors
      act(() => {
        result.current.dismissMessage()
        result.current.dismissMessage()
        result.current.dismissMessage()
      })

      // Should handle gracefully without errors
      expect(() => {
        const UpdatedToastContainer = result.current.ToastContainer
        rerender(<UpdatedToastContainer />)
      }).not.toThrow()
    })
  })
})