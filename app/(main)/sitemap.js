export default function sitemap() {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://wordcy.com'
  const now = new Date().toISOString()
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${base}/explore`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${base}/dashboard`, lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${base}/quotes`, lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${base}/books`, lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${base}/profile`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
  ]
}

