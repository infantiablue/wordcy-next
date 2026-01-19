import { BASE_URL } from '@/lib/constants'

/**
 * Ping Google to re-crawl sitemap
 * https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap#addsitemap
 *
 * @returns {Promise<{success: boolean, status?: number, error?: string}>}
 */
export async function pingGoogle() {
  const sitemapUrl = encodeURIComponent(`${BASE_URL}/sitemap.xml`)
  const pingUrl = `https://www.google.com/ping?sitemap=${sitemapUrl}`

  try {
    const response = await fetch(pingUrl, { method: 'GET' })
    return { success: response.ok, status: response.status }
  } catch (error) {
    console.error('Google ping failed:', error.message)
    return { success: false, error: error.message }
  }
}

/**
 * IndexNow protocol - notify multiple search engines (Bing, Yandex, DuckDuckGo)
 * https://www.indexnow.org/documentation
 *
 * @param {string|string[]} urls - URL(s) to submit for indexing
 * @returns {Promise<{success: boolean, status?: number, error?: string}>}
 */
export async function submitIndexNow(urls) {
  const key = process.env.INDEXNOW_KEY
  if (!key) {
    console.warn('INDEXNOW_KEY not configured')
    return { success: false, error: 'INDEXNOW_KEY not configured' }
  }

  // IndexNow accepts batch of up to 10,000 URLs
  const urlList = Array.isArray(urls) ? urls : [urls]

  // Convert relative URLs to absolute
  const absoluteUrls = urlList.map(url =>
    url.startsWith('http') ? url : `${BASE_URL}${url}`
  )

  const payload = {
    host: new URL(BASE_URL).host,
    key,
    keyLocation: `${BASE_URL}/${key}.txt`,
    urlList: absoluteUrls
  }

  try {
    // Submit to IndexNow API (shared by Bing, Yandex, and others)
    const response = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload)
    })

    // 200 = OK, 202 = Accepted (URLs queued for crawling)
    return {
      success: response.ok || response.status === 202,
      status: response.status,
      urlCount: absoluteUrls.length
    }
  } catch (error) {
    console.error('IndexNow submission failed:', error.message)
    return { success: false, error: error.message }
  }
}

/**
 * Notify all search engines of content changes
 * - Pings Google to re-crawl sitemap
 * - Submits specific URLs to IndexNow (Bing, Yandex, etc.)
 *
 * @param {string[]} urls - Optional specific URLs to submit to IndexNow
 * @returns {Promise<{google: object, indexNow: object}>}
 */
export async function notifySearchEngines(urls = []) {
  const results = await Promise.allSettled([
    pingGoogle(),
    urls.length > 0 ? submitIndexNow(urls) : Promise.resolve({ skipped: true })
  ])

  return {
    google: results[0].status === 'fulfilled' ? results[0].value : { error: results[0].reason?.message },
    indexNow: results[1].status === 'fulfilled' ? results[1].value : { error: results[1].reason?.message }
  }
}

/**
 * Submit a single URL to IndexNow (fire-and-forget)
 * Use this after creating/updating content
 *
 * @param {string} url - URL path to submit (e.g., '/book/the-great-gatsby')
 */
export function notifyUrlChange(url) {
  submitIndexNow(url).catch((err) => {
    // Fire-and-forget: log for debugging but don't block
    console.error('IndexNow fire-and-forget failed:', err.message)
  })
}
