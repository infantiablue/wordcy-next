import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'

export const revalidate = 30

function cacheHeaders({ random }) {
  // Random mode should be short-lived to allow rotation
  const seconds = random ? 15 : 60
  const smax = random ? 30 : 300
  return {
    'Cache-Control': `public, max-age=${seconds}, s-maxage=${smax}, stale-while-revalidate=300`,
  }
}

// Initialize Supabase client that can read crawled quotes
function getSupabaseClient() {
  return createServiceClient()
}

// Fisher-Yates shuffle for better randomness
function shuffleArray(array) {
  const shuffled = [...array]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '12')
    const category = searchParams.get('category')
    const search = searchParams.get('search')
    const author = searchParams.get('author')
    const random = searchParams.get('random') === 'true'

    // Try to get data from database
    try {
      const supabase = getSupabaseClient()

      // Build query
      let query = supabase
        .from('crawled_quotes')
        .select('*')

      // Apply random ordering if requested, otherwise order by created_at
      if (random) {
        query = query.order('id', { ascending: false }) // Use a more predictable order then randomize in code
      } else {
        query = query.order('created_at', { ascending: false })
      }

      // Apply filters
      if (category && category !== 'all') {
        query = query.eq('category', category)
      }

      if (author && author !== 'all') {
        query = query.eq('author', author)
      }

      if (search) {
        query = query.or(
          `content.ilike.%${search}%,book_title.ilike.%${search}%,author.ilike.%${search}%`
        )
      }

      // Get total count for pagination
      const { count, error: countError } = await supabase
        .from('crawled_quotes')
        .select('*', { count: 'exact', head: true })

      if (countError) {
        console.error('Count query error:', countError)
        throw countError
      }

      // Apply pagination and execute query
      const offset = (page - 1) * limit
      const { data: quotes, error: queryError } = await query
        .range(offset, offset + limit - 1)

      if (queryError) {
        console.error('Data query error:', queryError)
        throw queryError
      }

      let finalQuotes = quotes || []

      // Apply Fisher-Yates shuffle for better randomness
      if (random && finalQuotes.length > 0) {
        finalQuotes = shuffleArray(finalQuotes)
      }

      const totalPages = Math.ceil((count || 0) / limit)

      if (process.env.NODE_ENV === 'development') {
        console.log(`Successfully fetched ${finalQuotes?.length || 0} quotes from database (total: ${count})`)
      }

      return NextResponse.json({
        quotes: finalQuotes,
        totalCount: count || 0,
        page,
        totalPages,
        hasMore: page < totalPages,
        mode: 'database'
      }, { headers: cacheHeaders({ random }) })

    } catch (dbError) {
      console.error('Database error in crawled-quotes:', dbError)

      // If tables don't exist, return empty result
      return NextResponse.json({
        quotes: [],
        totalCount: 0,
        page,
        totalPages: 0,
        hasMore: false,
        message: 'No quotes available. Database tables may not be set up.'
      }, { headers: cacheHeaders({ random }) })
    }
  } catch (error) {
    console.error('Crawled quotes API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500, headers: cacheHeaders({ random: true }) })
  }
}

export async function POST(request) {
  try {
    const body = await request.json()
    const { action } = body

    if (action === 'get_categories') {
      try {
        const supabase = getSupabaseClient()
        const { data: quotes, error } = await supabase
          .from('crawled_quotes')
          .select('category')

        if (error) {
          console.error('Categories query error:', error)
          return Response.json({ categories: [] })
        }

        const uniqueCategories = [...new Set(quotes?.map(quote => quote.category).filter(Boolean))] || []

        if (process.env.NODE_ENV === 'development') {
          console.log(`Fetched ${uniqueCategories.length} categories from database`)
        }

        return NextResponse.json({ categories: uniqueCategories.sort() }, { headers: cacheHeaders({ random: false }) })

      } catch (dbError) {
        console.error('Database error for categories:', dbError)
        return Response.json({ categories: [] })
      }
    }

    if (action === 'get_authors') {
      try {
        const supabase = getSupabaseClient()
        const { data: quotes, error } = await supabase
          .from('crawled_quotes')
          .select('author')

        if (error) {
          console.error('Authors query error:', error)
          return Response.json({ authors: [] })
        }

        const uniqueAuthors = [...new Set(quotes?.map(quote => quote.author).filter(Boolean))] || []

        if (process.env.NODE_ENV === 'development') {
          console.log(`Fetched ${uniqueAuthors.length} authors from database`)
        }

        return NextResponse.json({ authors: uniqueAuthors.sort() }, { headers: cacheHeaders({ random: false }) })

      } catch (dbError) {
        console.error('Database error for authors:', dbError)
        return Response.json({ authors: [] })
      }
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400, headers: cacheHeaders({ random: false }) })
  } catch (error) {
    console.error('Crawled quotes POST API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500, headers: cacheHeaders({ random: true }) })
  }
}
