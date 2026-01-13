/**
 * Shared book cover skeleton component
 * Used across loading.js files for consistent loading states
 */
export function BookCoverSkeleton({ className = '' }) {
	return (
		<div className={`aspect-[2/3] bg-gray-200 dark:bg-gray-700 rounded-xl shadow-lg animate-pulse ${className}`} />
	);
}
