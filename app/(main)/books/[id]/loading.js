import { QuoteSkeleton } from '@/components/skeletons/quote-skeleton'

export default function BookDetailLoading() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Back Button skeleton */}
          <div className="h-5 w-32 bg-gray-200 dark:bg-gray-700 rounded mb-6 animate-pulse" />

          {/* Book Header skeleton */}
          <header className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-8 animate-pulse">
            <div className="flex flex-col sm:flex-row gap-6">
              {/* Book Cover skeleton */}
              <div className="shrink-0 mx-auto sm:mx-0">
                <div className="w-40 h-60 bg-gray-300 dark:bg-gray-600 rounded-lg" />
              </div>

              {/* Book Details skeleton */}
              <div className="flex-1 text-center sm:text-left">
                <div className="h-8 w-3/4 bg-gray-200 dark:bg-gray-700 rounded mb-3 mx-auto sm:mx-0" />
                <div className="h-5 w-1/2 bg-gray-200 dark:bg-gray-700 rounded mb-3 mx-auto sm:mx-0" />
                <div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded mb-4 mx-auto sm:mx-0" />

                {/* Metadata skeleton */}
                <div className="flex flex-wrap gap-4 justify-center sm:justify-start mb-4">
                  <div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded" />
                  <div className="h-4 w-20 bg-gray-200 dark:bg-gray-700 rounded" />
                </div>

                {/* Add Quote Button skeleton */}
                <div className="flex justify-center sm:justify-start">
                  <div className="h-10 w-32 bg-gray-300 dark:bg-gray-600 rounded-lg" />
                </div>
              </div>
            </div>
          </header>

          {/* Quotes section skeleton */}
          <div className="mb-8">
            <div className="h-6 w-48 bg-gray-200 dark:bg-gray-700 rounded mb-4 animate-pulse" />
            <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <QuoteSkeleton key={i} variant="book-page" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
