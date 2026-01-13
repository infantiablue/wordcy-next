import { BASE_URL } from '@/lib/constants'
import { createServiceClient } from '@/lib/supabase/service'

// Revalidate sitemap every 24 hours
export const revalidate = 86400

export default async function sitemap() {
  const now = new Date().toISOString()

  // Static pages
  const staticPages = [
    { url: `${BASE_URL}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${BASE_URL}/explore`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${BASE_URL}/zen`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${BASE_URL}/privacy`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${BASE_URL}/terms`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${BASE_URL}/auth/login`, lastModified: now, changeFrequency: 'monthly', priority: 0.3 },
    { url: `${BASE_URL}/auth/signup`, lastModified: now, changeFrequency: 'monthly', priority: 0.3 },
  ]

  try {
    const supabase = createServiceClient()

    // Fetch quotes and profiles in parallel for better performance
    // Increased limits for better SEO coverage
    const [quotesResult, profilesResult] = await Promise.all([
      supabase
        .from('quotes')
        .select('id, updated_at')
        .eq('is_public', true)
        .order('updated_at', { ascending: false })
        .limit(2000), // Increased from 1000
      supabase
        .from('profiles')
        .select('username, updated_at')
        .not('username', 'is', null)
        .limit(1000), // Increased from 500
    ])

    const quotePages = (quotesResult.data || []).map((quote) => ({
      url: `${BASE_URL}/q/${quote.id}`,
      lastModified: quote.updated_at || now,
      changeFrequency: 'weekly',
      priority: 0.6,
    }))

    const profilePages = (profilesResult.data || []).map((profile) => ({
      url: `${BASE_URL}/u/${profile.username}`,
      lastModified: profile.updated_at || now,
      changeFrequency: 'weekly',
      priority: 0.5,
    }))

    return [...staticPages, ...quotePages, ...profilePages]
  } catch (error) {
    // If database fetch fails, return static pages only
    console.error('Sitemap generation error:', error)
    return staticPages
  }
}

