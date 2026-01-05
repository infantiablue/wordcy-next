import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'

export const dynamic = 'force-dynamic'

// Fisher-Yates shuffle for unbiased randomness
function shuffleArray(array) {
  const shuffled = [...array]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

export async function GET() {
  try {
    const supabase = createServiceClient()

    // Fetch a pool of crawled quotes to ensure book diversity
    const { data: pool, error } = await supabase
      .from('quotes')
      .select(`
        id,
        content,
        books (
          title,
          author,
          cover_url,
          thumbnail_url
        )
      `)
      .eq('source', 'crawled')
      .limit(100)

    if (error) {
      console.error('Auth quotes query error:', error)
      return NextResponse.json({ quotes: [] }, {
        headers: { 'Cache-Control': 'public, max-age=60' }
      })
    }

    if (!pool || pool.length === 0) {
      return NextResponse.json({ quotes: [] }, {
        headers: { 'Cache-Control': 'public, max-age=60' }
      })
    }

    // Shuffle and pick 5 quotes from 5 different books
    const shuffled = shuffleArray(pool)
    const seenBooks = new Set()
    const diverseQuotes = []

    for (const quote of shuffled) {
      const bookKey = `${quote.books?.title}|${quote.books?.author}`
      if (!seenBooks.has(bookKey) && quote.books) {
        seenBooks.add(bookKey)
        diverseQuotes.push({
          id: quote.id,
          content: quote.content,
          author: quote.books.author,
          book_title: quote.books.title,
          book_cover_url: quote.books.cover_url || quote.books.thumbnail_url
        })
        if (diverseQuotes.length >= 5) break
      }
    }

    return NextResponse.json({ quotes: diverseQuotes }, {
      headers: {
        'Cache-Control': 'public, max-age=30, s-maxage=60, stale-while-revalidate=300'
      }
    })
  } catch (error) {
    console.error('Auth quotes API error:', error)
    return NextResponse.json({ quotes: [] }, {
      headers: { 'Cache-Control': 'public, max-age=60' }
    })
  }
}
