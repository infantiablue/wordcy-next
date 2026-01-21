'use client'

// Pre-defined star positions for consistent server/client rendering
// Distributed across viewport with varying sizes and animation delays
const stars = [
  // Top section
  { x: 8, y: 4, size: 1, delay: 0 },
  { x: 25, y: 7, size: 1.5, delay: 2.1 },
  { x: 42, y: 3, size: 1, delay: 0.8 },
  { x: 58, y: 6, size: 1, delay: 3.2 },
  { x: 75, y: 5, size: 1.5, delay: 1.5 },
  { x: 92, y: 4, size: 1, delay: 2.8 },

  // Upper-mid section
  { x: 5, y: 14, size: 1.5, delay: 1.2 },
  { x: 18, y: 18, size: 1, delay: 3.8 },
  { x: 35, y: 12, size: 1, delay: 0.5 },
  { x: 52, y: 16, size: 2, delay: 2.5 },
  { x: 68, y: 14, size: 1, delay: 1.8 },
  { x: 85, y: 18, size: 1.5, delay: 3.5 },

  // Mid section
  { x: 12, y: 26, size: 1, delay: 2.2 },
  { x: 28, y: 24, size: 1.5, delay: 0.3 },
  { x: 45, y: 28, size: 1, delay: 3.1 },
  { x: 62, y: 22, size: 1, delay: 1.6 },
  { x: 78, y: 27, size: 2, delay: 2.9 },
  { x: 95, y: 25, size: 1, delay: 0.9 },

  // Lower-mid section
  { x: 3, y: 35, size: 1, delay: 3.4 },
  { x: 22, y: 38, size: 1.5, delay: 1.1 },
  { x: 38, y: 34, size: 1, delay: 2.7 },
  { x: 55, y: 37, size: 1, delay: 0.6 },
  { x: 72, y: 36, size: 1.5, delay: 3.9 },
  { x: 88, y: 33, size: 1, delay: 1.4 },

  // Mid-bottom section
  { x: 15, y: 45, size: 1, delay: 0.4 },
  { x: 32, y: 48, size: 1.5, delay: 2.3 },
  { x: 48, y: 44, size: 1, delay: 1.7 },
  { x: 65, y: 47, size: 1, delay: 3.6 },
  { x: 82, y: 45, size: 1.5, delay: 0.2 },

  // Lower section
  { x: 7, y: 55, size: 1, delay: 2.0 },
  { x: 25, y: 58, size: 1, delay: 3.3 },
  { x: 42, y: 54, size: 1.5, delay: 1.0 },
  { x: 60, y: 57, size: 1, delay: 2.6 },
  { x: 77, y: 55, size: 1, delay: 0.7 },
  { x: 93, y: 52, size: 1, delay: 3.0 },

  // Bottom section (near grid fade)
  { x: 18, y: 65, size: 1, delay: 1.3 },
  { x: 35, y: 68, size: 1, delay: 2.8 },
  { x: 52, y: 64, size: 1.5, delay: 0.1 },
  { x: 70, y: 67, size: 1, delay: 3.7 },
  { x: 87, y: 63, size: 1, delay: 1.9 },
]

export function SparklingStars() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none hidden dark:block">
      {stars.map((star, i) => (
        <div
          key={i}
          className="absolute rounded-full bg-slate-300/60 animate-sparkle"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            animationDelay: `${star.delay}s`,
          }}
        />
      ))}
    </div>
  )
}
