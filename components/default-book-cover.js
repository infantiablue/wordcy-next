'use client'

/**
 * DefaultBookCover - A gradient-based fallback cover for books without images
 * Used when book cover URL is missing or fails to load
 */
export default function DefaultBookCover({ title, author, width = 80, height = 120 }) {
  return (
    <div
      className="flex flex-col justify-between p-2 bg-gradient-to-br from-amber-300 via-amber-200 to-orange-100 text-gray-800 rounded-lg shadow-lg relative overflow-hidden"
      style={{ width, height, minWidth: width, minHeight: height }}
    >
      {/* Decorative pattern overlay */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-1 left-1 w-2 h-2 border border-white rounded-full"></div>
        <div className="absolute top-2 right-1 w-1 h-1 border border-white rotate-45"></div>
        <div className="absolute bottom-3 left-1 w-1.5 h-1.5 border border-white"></div>
        <div className="absolute bottom-1 right-1 w-1 h-1 bg-white rounded-full"></div>
      </div>

      {/* Content */}
      <div className="relative z-10">
        <div className="text-[8px] font-medium opacity-75 mb-1">BOOK</div>
        <h3 className="text-[10px] font-bold leading-tight mb-1 line-clamp-2">
          {title || 'Book Title'}
        </h3>
      </div>

      <div className="relative z-10">
        <div className="text-[7px] opacity-75 mb-1">by</div>
        <div className="text-[8px] font-medium line-clamp-1">
          {author || 'Author'}
        </div>
      </div>
    </div>
  )
}
