import { BookCoverSkeleton } from '@/components/skeletons/book-cover-skeleton'
import { QuoteSkeleton } from '@/components/skeletons/quote-skeleton'

export default function AuthorLoading() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Breadcrumb skeleton */}
          <div className="h-4 w-48 bg-gray-200 dark:bg-gray-700 rounded mb-8 animate-pulse" />

          {/* Header skeleton */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-8">
            <div className="h-8 w-48 bg-gray-200 dark:bg-gray-700 rounded mb-2 animate-pulse" />
            <div className="h-4 w-32 bg-gray-200 dark:bg-gray-700 rounded mb-4 animate-pulse" />
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <div className="h-4 w-full bg-gray-200 dark:bg-gray-700 rounded mb-2 animate-pulse" />
              <div className="h-4 w-3/4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
            </div>
          </div>

          {/* Books section skeleton */}
          <div className="mb-8">
            <div className="h-6 w-32 bg-gray-200 dark:bg-gray-700 rounded mb-4 animate-pulse" />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="bg-white dark:bg-gray-800 rounded-lg p-3">
                  <BookCoverSkeleton className="mx-auto mb-2" />
                  <div className="h-4 w-full bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                </div>
              ))}
            </div>
          </div>

          {/* Quotes section skeleton */}
          <div className="mb-8">
            <div className="h-6 w-36 bg-gray-200 dark:bg-gray-700 rounded mb-4 animate-pulse" />
            <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <QuoteSkeleton key={i} variant="masonry" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
