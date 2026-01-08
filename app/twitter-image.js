import { ImageResponse } from 'next/og'

export const runtime = 'edge'

export const alt = 'Wordcy - Your Personal Quote Sanctuary'
export const size = {
  width: 1200,
  height: 675,
}
export const contentType = 'image/png'

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 50%, #dc2626 100%)',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        {/* Logo area */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 40,
          }}
        >
          <div
            style={{
              width: 120,
              height: 120,
              borderRadius: 24,
              backgroundColor: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            }}
          >
            <svg
              width="72"
              height="72"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
            </svg>
          </div>
        </div>

        {/* Title */}
        <h1
          style={{
            fontSize: 72,
            fontWeight: 800,
            color: 'white',
            margin: 0,
            textShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
          }}
        >
          Wordcy
        </h1>

        {/* Tagline */}
        <p
          style={{
            fontSize: 36,
            color: 'rgba(255, 255, 255, 0.9)',
            margin: '20px 0 0 0',
            textShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
          }}
        >
          Your Personal Quote Sanctuary
        </p>

        {/* Features */}
        <div
          style={{
            display: 'flex',
            gap: 40,
            marginTop: 60,
          }}
        >
          {['Save Quotes', 'Zen Mode', 'Smart Collections'].map((feature) => (
            <div
              key={feature}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                padding: '12px 24px',
                borderRadius: 50,
              }}
            >
              <span style={{ fontSize: 24, color: 'white' }}>✓</span>
              <span style={{ fontSize: 24, color: 'white', fontWeight: 500 }}>{feature}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
    }
  )
}
