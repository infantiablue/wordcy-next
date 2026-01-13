/**
 * Shared quote skeleton component
 * Used for loading states in lists and grids
 */
export function QuoteSkeleton({ variant = 'list' }) {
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
