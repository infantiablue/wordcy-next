import { BASE_URL } from '@/lib/constants'

export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/explore',
          '/zen',
          '/q/',
          '/u/',
          '/author/',
          '/book/',
          '/authors',
          '/books-browse',
          '/api/og/',  // Allow OG image generation for social media crawlers
        ],
        disallow: [
          '/admin/',
          '/dashboard/',
          '/profile/',
          '/quotes/',
          '/books/',        // User's private books page (not /book/ which is public)
          '/api/',
          '/auth/',
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  }
}

