import Link from 'next/link'

export const metadata = {
	robots: {
		index: false,
		follow: true,
	},
}

export default function NotFound() {
	return (
		<div className='min-h-screen flex items-center justify-center px-4 py-16'>
			<div className='max-w-2xl w-full text-center'>
				{/* Icon - Open book matching landing page feature cards */}
				<div className='flex justify-center mb-8'>
					<div className='w-20 h-20 bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 rounded-xl flex items-center justify-center'>
						<svg
							className='w-10 h-10 text-amber-700 dark:text-amber-300'
							fill='none'
							stroke='currentColor'
							viewBox='0 0 24 24'
							aria-hidden='true'
						>
							<path
								strokeLinecap='round'
								strokeLinejoin='round'
								strokeWidth={1.5}
								d='M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253'
							/>
						</svg>
					</div>
				</div>

				{/* 404 Number - matching landing page gradient text */}
				<h1 className='text-6xl md:text-7xl lg:text-8xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent mb-6'>
					404
				</h1>

				{/* Heading - matching landing page typography */}
				<h2 className='text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4'>
					Page Not Found
				</h2>

				{/* Description - matching landing page text styles */}
				<p className='text-lg md:text-xl text-gray-700 dark:text-gray-300 mb-8 max-w-2xl mx-auto'>
					This page seems to have wandered off. Let&apos;s get you back to your quotes.
				</p>

				{/* CTAs - Static navigation for faster loading */}
				<div className='flex flex-col sm:flex-row gap-4 justify-center mb-12'>
					<Link
						href='/'
						className='px-8 py-4 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-xl font-semibold text-lg hover:from-amber-700 hover:to-orange-700 transition-all shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 hover:scale-105'
					>
						Back to Home
					</Link>
					<Link
						href='/explore'
						className='px-8 py-4 border-2 border-amber-600 text-amber-700 dark:text-amber-300 rounded-xl font-semibold text-lg hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-all'
					>
						Explore Quotes
					</Link>
				</div>

				{/* Inspiring quote */}
				<div className='pt-8 border-t border-gray-200 dark:border-gray-700 max-w-md mx-auto'>
					<p className='text-gray-700 dark:text-gray-300 text-sm italic'>
						&ldquo;Not all those who wander are lost.&rdquo;
					</p>
					<p className='mt-2 text-amber-700 dark:text-amber-300 text-sm font-medium'>
						— J.R.R. Tolkien
					</p>
				</div>
			</div>
		</div>
	)
}
