import { BASE_URL } from '@/lib/constants'

export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/api/og/',  // Allow OG image generation for social media crawlers
        ],
        disallow: [
          '/admin/',
          '/dashboard/',
          '/profile/',
          '/quotes/',
          '/books/',
          '/api/',
          '/auth/callback',
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  }
}

