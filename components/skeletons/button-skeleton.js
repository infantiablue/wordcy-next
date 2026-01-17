/**
 * Skeleton loading state for buttons
 * Used in auth pages while loading provider configuration
 */
export function ButtonSkeleton({ className = '' }) {
  return (
    <div
      className={`w-full bg-gray-200 dark:bg-gray-700 rounded-lg h-12 animate-pulse ${className}`}
    />
  )
}
