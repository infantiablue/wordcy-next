export default function AuthorsLoading() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Breadcrumb skeleton */}
          <div className="h-4 w-32 bg-gray-200 dark:bg-gray-700 rounded mb-8 animate-pulse" />

          {/* Header skeleton */}
          <div className="mb-8">
            <div className="h-8 w-48 bg-gray-200 dark:bg-gray-700 rounded mb-2 animate-pulse" />
            <div className="h-4 w-96 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
          </div>

          {/* Letter nav skeleton */}
          <div className="mb-8 flex flex-wrap gap-2">
            {Array.from({ length: 26 }).map((_, i) => (
              <div
                key={i}
                className="w-8 h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"
              />
            ))}
          </div>

          {/* Authors list skeleton */}
          <div className="space-y-8">
            {['A', 'B', 'C'].map((letter) => (
              <div key={letter}>
                <div className="h-6 w-8 bg-gray-200 dark:bg-gray-700 rounded mb-4 animate-pulse" />
                <div className="grid gap-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div
                      key={i}
                      className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="h-5 w-32 bg-gray-200 dark:bg-gray-700 rounded mb-2 animate-pulse" />
                          <div className="h-4 w-16 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                        </div>
                        <div className="text-right">
                          <div className="h-6 w-8 bg-gray-200 dark:bg-gray-700 rounded mb-1 animate-pulse" />
                          <div className="h-3 w-12 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                        </div>
                      </div>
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
