/**
 * Shared quote skeleton component
 * Used for loading states in lists and grids
 */
export function QuoteSkeleton({ variant = 'list' }) {
	// Masonry variant - card with book cover header (for quotes/explore pages)
	if (variant === 'masonry') {
		return (
			<div className="break-inside-avoid mb-6 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden animate-pulse">
				{/* Book cover header skeleton */}
				<div className="relative h-32 bg-gradient-to-r from-gray-300 to-gray-400 dark:from-gray-600 dark:to-gray-700">
					<div className="absolute bottom-0 left-4">
						<div className="w-20 h-30 bg-gray-400 dark:bg-gray-500 rounded shadow-lg" />
					</div>
				</div>

				{/* Content skeleton */}
				<div className="p-6">
					<div className="space-y-3">
						<div className="h-4 bg-gray-200 dark:bg-gray-600 rounded w-full" />
						<div className="h-4 bg-gray-200 dark:bg-gray-600 rounded w-5/6" />
						<div className="h-4 bg-gray-200 dark:bg-gray-600 rounded w-4/6" />
					</div>

					{/* Footer skeleton */}
					<div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-200 dark:border-gray-600">
						<div className="flex items-center space-x-4">
							<div className="h-3 bg-gray-200 dark:bg-gray-600 rounded w-16" />
							<div className="h-3 bg-gray-200 dark:bg-gray-600 rounded w-12" />
						</div>
						<div className="flex space-x-2">
							<div className="h-6 bg-gray-200 dark:bg-gray-600 rounded w-12" />
							<div className="h-6 bg-gray-200 dark:bg-gray-600 rounded w-14" />
						</div>
					</div>
				</div>
			</div>
		);
	}

	// Book page variant - card without book header (for book detail page)
	if (variant === 'book-page') {
		return (
			<div className="break-inside-avoid mb-6 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 animate-pulse">
				{/* Quote content skeleton */}
				<div className="space-y-3 mb-4">
					<div className="h-4 w-full bg-gray-200 dark:bg-gray-700 rounded" />
					<div className="h-4 w-full bg-gray-200 dark:bg-gray-700 rounded" />
					<div className="h-4 w-5/6 bg-gray-200 dark:bg-gray-700 rounded" />
				</div>

				{/* Footer skeleton */}
				<div className="border-t border-gray-200 dark:border-gray-700 pt-3 mt-4">
					<div className="flex items-center justify-between">
						<div className="flex gap-3">
							<div className="h-6 w-12 bg-gray-200 dark:bg-gray-700 rounded" />
							<div className="h-6 w-12 bg-gray-200 dark:bg-gray-700 rounded" />
							<div className="h-6 w-8 bg-gray-200 dark:bg-gray-700 rounded" />
						</div>
						<div className="h-4 w-16 bg-gray-200 dark:bg-gray-700 rounded" />
					</div>
				</div>
			</div>
		);
	}

	if (variant === 'grid') {
		return (
			<div className='bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700'>
				{/* Quote content skeleton */}
				<div className='mb-4 space-y-3'>
					<div className='h-4 w-full bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
					<div className='h-4 w-full bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
					<div className='h-4 w-5/6 bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
				</div>

				{/* Book info skeleton */}
				<div className='space-y-2 mb-4'>
					<div className='h-3 w-32 bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
					<div className='h-3 w-48 bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
				</div>

				{/* Actions skeleton */}
				<div className='flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700'>
					<div className='flex gap-4'>
						<div className='h-8 w-8 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse' />
						<div className='h-8 w-8 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse' />
					</div>
					<div className='h-8 w-8 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse' />
				</div>
			</div>
		);
	}

	// List variant (default)
	return (
		<div className='relative pl-6 border-l-4 border-gray-200 dark:border-gray-700'>
			<div className='space-y-3'>
				<div className='h-4 w-full bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
				<div className='h-4 w-5/6 bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
				<div className='h-3 w-48 bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
			</div>
		</div>
	);
}
