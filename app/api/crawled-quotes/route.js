import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { escapeSqlPattern } from '@/lib/utils'

export const dynamic = 'force-dynamic'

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
    const authorSearch = searchParams.get('author_search')
    const bookSearch = searchParams.get('book_search')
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

      if (authorSearch) {
        query = query.ilike('author', `%${escapeSqlPattern(authorSearch)}%`)
      }

      if (bookSearch) {
        query = query.ilike('book_title', `%${escapeSqlPattern(bookSearch)}%`)
      }

      if (search) {
        const escapedSearch = escapeSqlPattern(search)
        query = query.or(
          `content.ilike.%${escapedSearch}%,book_title.ilike.%${escapedSearch}%,author.ilike.%${escapedSearch}%`
        )
      }

      // Get total count for pagination (with same filters applied)
      let countQuery = supabase
        .from('crawled_quotes')
        .select('*', { count: 'exact', head: true })

      // Apply same filters to count query
      if (category && category !== 'all') {
        countQuery = countQuery.eq('category', category)
      }
      if (author && author !== 'all') {
        countQuery = countQuery.eq('author', author)
      }
      if (authorSearch) {
        countQuery = countQuery.ilike('author', `%${escapeSqlPattern(authorSearch)}%`)
      }
      if (bookSearch) {
        countQuery = countQuery.ilike('book_title', `%${escapeSqlPattern(bookSearch)}%`)
      }
      if (search) {
        const escapedSearch = escapeSqlPattern(search)
        countQuery = countQuery.or(
          `content.ilike.%${escapedSearch}%,book_title.ilike.%${escapedSearch}%,author.ilike.%${escapedSearch}%`
        )
      }

      const { count, error: countError } = await countQuery

      if (countError) {
        console.error('Count query error:', countError)
        throw countError
      }

      let finalQuotes = []

      if (random) {
        // For random mode, fetch a larger pool to ensure book diversity
        const totalCount = count || 0

        if (totalCount === 0) {
          finalQuotes = []
        } else {
          // Fetch many more quotes to ensure we have enough unique books
          // For 5 quotes, we need at least 5 unique books
          const poolSize = Math.min(limit * 20, totalCount, 200)

          let poolQuery = supabase
            .from('crawled_quotes')
            .select('*')

          // Apply same filters to pool query
          if (category && category !== 'all') {
            poolQuery = poolQuery.eq('category', category)
          }
          if (author && author !== 'all') {
            poolQuery = poolQuery.eq('author', author)
          }
          if (authorSearch) {
            poolQuery = poolQuery.ilike('author', `%${escapeSqlPattern(authorSearch)}%`)
          }
          if (bookSearch) {
            poolQuery = poolQuery.ilike('book_title', `%${escapeSqlPattern(bookSearch)}%`)
          }
          if (search) {
            const escapedSearch = escapeSqlPattern(search)
            poolQuery = poolQuery.or(
              `content.ilike.%${escapedSearch}%,book_title.ilike.%${escapedSearch}%,author.ilike.%${escapedSearch}%`
            )
          }

          const { data: pool, error: poolError } = await poolQuery
            .limit(poolSize)

          if (poolError) {
            console.error('Pool query error:', poolError)
            throw poolError
          }

          // Deduplicate by book: pick one random quote per book for variety
          const shuffledPool = shuffleArray(pool || [])
          const seenBooks = new Set()
          const diverseQuotes = []

          for (const quote of shuffledPool) {
            const bookKey = `${quote.book_title}|${quote.author}`
            if (!seenBooks.has(bookKey)) {
              seenBooks.add(bookKey)
              diverseQuotes.push(quote)
              if (diverseQuotes.length >= limit) break
            }
          }

          // If not enough unique books, fill with remaining quotes
          if (diverseQuotes.length < limit) {
            const selectedIds = new Set(diverseQuotes.map(q => q.id))
            for (const quote of shuffledPool) {
              if (!selectedIds.has(quote.id)) {
                selectedIds.add(quote.id)
                diverseQuotes.push(quote)
                if (diverseQuotes.length >= limit) break
              }
            }
          }

          finalQuotes = diverseQuotes
        }
      } else {
        // Regular pagination
        const offset = (page - 1) * limit
        const { data: quotes, error: queryError } = await query
          .range(offset, offset + limit - 1)

        if (queryError) {
          console.error('Data query error:', queryError)
          throw queryError
        }

        finalQuotes = quotes || []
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
