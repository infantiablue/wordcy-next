/**
 * Shared loading spinner component
 * Used for full-page and inline loading states
 */

/**
 * Full-page centered loading spinner with optional message
 * @param {string} message - Optional loading message
 * @param {string} size - Spinner size: 'sm', 'md', 'lg' (default: 'lg')
 */
export function LoadingSpinner({ message, size = 'lg' }) {
  const sizeClasses = {
    sm: 'w-8 h-8 border-2',
    md: 'w-12 h-12 border-3',
    lg: 'w-16 h-16 border-4',
  }

  const spinnerSize = sizeClasses[size] || sizeClasses.lg

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center">
        <div className="relative">
          <div
            className={`${spinnerSize} border-amber-200 dark:border-amber-800 rounded-full animate-spin border-t-amber-600 dark:border-t-amber-400 mx-auto`}
          />
          <div
            className={`absolute inset-0 ${spinnerSize} border-transparent rounded-full animate-ping border-t-amber-400 mx-auto opacity-30`}
          />
        </div>
        {message && (
          <p className="text-gray-700 dark:text-gray-300 mt-6 text-lg">
            {message}
          </p>
        )}
      </div>
    </div>
  )
}

/**
 * Inline spinner for buttons and small loading indicators
 * @param {string} size - Spinner size: 'xs', 'sm', 'md' (default: 'sm')
 * @param {string} className - Additional CSS classes
 */
export function InlineSpinner({ size = 'sm', className = '' }) {
  const sizeClasses = {
    xs: 'w-3 h-3 border',
    sm: 'w-5 h-5 border-2',
    md: 'w-6 h-6 border-2',
  }

  const spinnerSize = sizeClasses[size] || sizeClasses.sm

  return (
    <div
      className={`${spinnerSize} border-current border-t-transparent rounded-full animate-spin ${className}`}
    />
  )
}
