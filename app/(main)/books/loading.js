import { BookCoverSkeleton } from '@/components/skeletons/book-cover-skeleton';

export default function BooksLoading() {
	return (
		<div className='min-h-screen'>
			<div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
				{/* Header skeleton */}
				<div className='mb-8'>
					<div className='h-8 w-32 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mb-2' />
					<div className='h-5 w-64 bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
				</div>

				{/* Search bar skeleton */}
				<div className='mb-8'>
					<div className='h-12 w-full max-w-md bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse' />
				</div>

				{/* Books grid skeleton */}
				<div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6'>
					{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
						<div key={i} className='space-y-3'>
							<BookCoverSkeleton className='shadow-lg' />
							<div className='space-y-2'>
								<div className='h-4 w-full bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
								<div className='h-4 w-3/4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
								<div className='h-3 w-1/2 bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
							</div>
						</div>
					))}
				</div>
			</div>
		</div>
	);
}
