/**
 * Shared background component for auth pages (login, signup)
 * Provides consistent gradient background with decorative elements
 */
export function AuthPageBackground({ children }) {
  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background with dark mode support */}
      <div className="absolute inset-0 bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        {/* Enhanced pattern overlay */}
        <div className="absolute inset-0 opacity-30 dark:opacity-20">
          <div
            className="w-full h-full"
            style={{
              backgroundImage: `
                radial-gradient(circle at 20% 20%, rgba(217, 119, 6, 0.15) 0%, transparent 50%),
                radial-gradient(circle at 80% 80%, rgba(245, 158, 11, 0.1) 0%, transparent 50%),
                radial-gradient(circle at 40% 40%, rgba(251, 191, 36, 0.1) 0%, transparent 50%),
                linear-gradient(135deg, transparent 40%, rgba(217, 119, 6, 0.03) 50%, transparent 60%)
              `,
              backgroundSize: '400px 400px, 300px 300px, 200px 200px, 100% 100%'
            }}
          />
        </div>

        {/* Floating geometric shapes */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-amber-200/20 dark:bg-amber-500/10 rounded-full blur-xl"></div>
          <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-yellow-200/20 dark:bg-amber-600/10 rounded-full blur-2xl"></div>
          <div className="absolute top-3/4 left-1/3 w-24 h-24 bg-orange-200/20 dark:bg-orange-500/10 rounded-full blur-lg"></div>
        </div>
      </div>

      {children}
    </div>
  )
}
