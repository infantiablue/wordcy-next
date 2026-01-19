import { NextResponse } from 'next/server'
import { verifyAdminAccess } from '@/lib/admin'
import { createClient } from '@/lib/supabase/server'
import {
  notifySearchEngines,
  pingGoogle,
  submitIndexNow
} from '@/lib/seo/search-engine-ping'

/**
 * POST /api/admin/sitemap-ping
 * Manually trigger search engine notifications
 *
 * Actions:
 * - ping-google: Ping Google to re-crawl sitemap
 * - index-now: Submit specific URLs to IndexNow (Bing, Yandex, etc.)
 * - notify-all: Ping Google AND submit URLs to IndexNow
 */
export async function POST(request) {
  const { authorized } = await verifyAdminAccess(createClient)
  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { action, urls } = await request.json()

    if (action === 'ping-google') {
      const result = await pingGoogle()
      return NextResponse.json({
        success: result.success,
        action: 'ping-google',
        ...result
      })
    }

    if (action === 'index-now') {
      if (!urls || urls.length === 0) {
        return NextResponse.json(
          { error: 'URLs required for IndexNow' },
          { status: 400 }
        )
      }
      const result = await submitIndexNow(urls)
      return NextResponse.json({
        success: result.success,
        action: 'index-now',
        ...result
      })
    }

    if (action === 'notify-all') {
      const result = await notifySearchEngines(urls || [])
      // Success if at least one service succeeded (or IndexNow was skipped)
      const googleSuccess = result.google?.success === true
      const indexNowSuccess = result.indexNow?.success === true || result.indexNow?.skipped === true
      return NextResponse.json({
        success: googleSuccess || indexNowSuccess,
        action: 'notify-all',
        ...result
      })
    }

    return NextResponse.json(
      { error: 'Invalid action. Use: ping-google, index-now, or notify-all' },
      { status: 400 }
    )
  } catch (error) {
    console.error('Sitemap ping error:', error)
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/admin/sitemap-ping
 * Get IndexNow configuration status
 */
export async function GET() {
  const { authorized } = await verifyAdminAccess(createClient)
  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const indexNowKey = process.env.INDEXNOW_KEY
  return NextResponse.json({
    indexNowConfigured: !!indexNowKey,
    keyLength: indexNowKey?.length || 0
  })
}
