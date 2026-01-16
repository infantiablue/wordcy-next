import { BookCoverSkeleton } from '@/components/skeletons/book-cover-skeleton'

export default function BooksLoading() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-5xl mx-auto">
          {/* Breadcrumb skeleton */}
          <div className="h-4 w-32 bg-gray-200 dark:bg-gray-700 rounded mb-8 animate-pulse" />

          {/* Header skeleton */}
          <div className="mb-8">
            <div className="h-8 w-48 bg-gray-200 dark:bg-gray-700 rounded mb-2 animate-pulse" />
            <div className="h-4 w-80 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
          </div>

          {/* Letter nav skeleton */}
          <div className="mb-8 flex flex-wrap gap-2">
            {Array.from({ length: 20 }).map((_, i) => (
              <div
                key={i}
                className="w-8 h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"
              />
            ))}
          </div>

          {/* Books grid skeleton */}
          <div className="space-y-12">
            {['A', 'B'].map((letter) => (
              <div key={letter}>
                <div className="h-6 w-8 bg-gray-200 dark:bg-gray-700 rounded mb-4 animate-pulse" />
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div
                      key={i}
                      className="bg-white dark:bg-gray-800 rounded-lg p-3"
                    >
                      <BookCoverSkeleton className="mx-auto mb-2 w-[120px] h-[180px]" />
                      <div className="h-4 w-full bg-gray-200 dark:bg-gray-700 rounded mb-1 animate-pulse" />
                      <div className="h-3 w-2/3 mx-auto bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
