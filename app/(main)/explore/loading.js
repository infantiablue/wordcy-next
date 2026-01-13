import { QuoteSkeleton } from '@/components/skeletons/quote-skeleton';

export default function ExploreLoading() {
	return (
		<div className='min-h-screen'>
			<div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
				{/* Header skeleton */}
				<div className='mb-8'>
					<div className='h-8 w-32 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mb-2' />
					<div className='h-5 w-96 bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
				</div>

				{/* Tabs skeleton */}
				<div className='mb-8 flex gap-4 border-b border-gray-200 dark:border-gray-700'>
					{[1, 2].map((i) => (
						<div key={i} className='h-10 w-32 bg-gray-200 dark:bg-gray-700 rounded-t animate-pulse' />
					))}
				</div>

				{/* Search bar skeleton (for Search tab) */}
				<div className='mb-8'>
					<div className='h-12 w-full max-w-md bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse' />
				</div>

				{/* Quotes grid skeleton */}
				<div className='grid gap-6 md:grid-cols-2 lg:grid-cols-3'>
					{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
						<QuoteSkeleton key={i} variant='grid' />
					))}
				</div>
			</div>
		</div>
	);
}
