import { QuoteSkeleton } from '@/components/skeletons/quote-skeleton';
import { BookCoverSkeleton } from '@/components/skeletons/book-cover-skeleton';

export default function DashboardLoading() {
	return (
		<div className='min-h-screen'>
			<div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
				{/* Header skeleton */}
				<div className='mb-6'>
					<div className='flex items-center space-x-4 mb-6 pl-2'>
						<div className='space-y-2'>
							<div className='h-8 w-48 bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
							<div className='h-6 w-96 bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
						</div>
					</div>
				</div>

				{/* Stats Cards skeleton */}
				<div className='grid grid-cols-1 md:grid-cols-3 gap-6 mb-12'>
					{[1, 2, 3].map((i) => (
						<div
							key={i}
							className='bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-2xl p-6 shadow-lg border border-gray-200/50 dark:border-gray-700/50'
						>
							<div className='flex items-center'>
								<div className='w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded-xl animate-pulse' />
								<div className='ml-6 space-y-2 flex-1'>
									<div className='h-8 w-16 bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
									<div className='h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
								</div>
							</div>
						</div>
					))}
				</div>

				{/* Content skeleton */}
				<div className='grid lg:grid-cols-2 gap-8'>
					{/* Recent Quotes skeleton */}
					<div className='bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-2xl p-8 shadow-lg border border-gray-200/50 dark:border-gray-700/50'>
						<div className='flex justify-between items-center mb-6'>
							<div className='h-6 w-32 bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
							<div className='h-4 w-16 bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
						</div>
						<div className='space-y-6'>
							{[1, 2, 3].map((i) => (
								<QuoteSkeleton key={i} />
							))}
						</div>
					</div>

					{/* Recent Books skeleton */}
					<div className='bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-2xl p-8 shadow-lg border border-gray-200/50 dark:border-gray-700/50'>
						<div className='flex justify-between items-center mb-6'>
							<div className='h-6 w-32 bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
							<div className='h-4 w-16 bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
						</div>
						<div className='grid grid-cols-3 gap-6'>
							{[1, 2, 3].map((i) => (
								<div key={i} className='space-y-3'>
									<BookCoverSkeleton />
									<div className='h-4 w-full bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
									<div className='h-3 w-3/4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse' />
								</div>
							))}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
