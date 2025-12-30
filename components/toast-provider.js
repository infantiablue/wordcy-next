'use client'

import { createContext, useContext, useState, useCallback, useRef } from 'react'

const ToastContext = createContext({})

export function ToastProvider({ children }) {
  const [message, setMessage] = useState({ type: '', text: '', visible: false })
  const timeoutRef = useRef(null)
  const exitTimeoutRef = useRef(null)

  const clearTimeouts = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
    if (exitTimeoutRef.current) {
      clearTimeout(exitTimeoutRef.current)
      exitTimeoutRef.current = null
    }
  }, [])

  const showMessage = useCallback((type, text) => {
    // Clear any existing timeouts
    clearTimeouts()

    setMessage({ type, text, visible: true })

    timeoutRef.current = setTimeout(() => {
      setMessage(prev => ({ ...prev, visible: false }))
      exitTimeoutRef.current = setTimeout(() => {
        setMessage({ type: '', text: '', visible: false })
      }, 300) // Wait for exit animation
    }, 5000) // Auto-hide after 5 seconds
  }, [clearTimeouts])

  const dismissMessage = useCallback(() => {
    clearTimeouts()
    setMessage(prev => ({ ...prev, visible: false }))
    exitTimeoutRef.current = setTimeout(() => {
      setMessage({ type: '', text: '', visible: false })
    }, 300) // Wait for exit animation
  }, [clearTimeouts])

  const showSuccess = useCallback((text) => showMessage('success', text), [showMessage])
  const showError = useCallback((text) => showMessage('error', text), [showMessage])

  return (
    <ToastContext.Provider value={{ showSuccess, showError, dismissMessage }}>
      {children}
      <ToastContainer message={message} onDismiss={dismissMessage} />
    </ToastContext.Provider>
  )
}

function ToastContainer({ message, onDismiss }) {
  if (!message.text) return null

  return (
    <div className={`fixed bottom-4 left-4 z-50 transition-all duration-300 ease-out ${
      message.visible
        ? 'translate-y-0 opacity-100'
        : 'translate-y-full opacity-0'
    }`}>
      <div className={`px-4 py-3 sm:px-6 sm:py-4 rounded-full shadow-xl flex items-center space-x-2 sm:space-x-3 backdrop-blur-sm border max-w-xs sm:max-w-sm ${
        message.type === 'success'
          ? 'bg-green-500 border-green-400 text-white'
          : 'bg-red-500 border-red-400 text-white'
      }`}>
        {message.type === 'success' ? (
          <svg className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
        ) : (
          <svg className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
        )}
        <span className="font-medium text-xs sm:text-sm break-words">{message.text}</span>
        <button
          onClick={onDismiss}
          className="text-white/80 hover:text-white transition-colors flex-shrink-0"
        >
          <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </button>
      </div>
    </div>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context || Object.keys(context).length === 0) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}
