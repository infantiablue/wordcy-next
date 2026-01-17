import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { escapeSqlPattern } from '@/lib/utils'

export const dynamic = 'force-dynamic'

function cacheHeaders({ random }) {
  // Skip caching for random mode - client uses cache-busting param and cooldown
  if (random) {
    return { 'Cache-Control': 'no-store' }
  }
  return {
    'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=300',
  }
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
      const supabase = createServiceClient()

      // Build query - now using unified quotes table with book join
      let query = supabase
        .from('quotes')
        .select(`
          id,
          content,
          page_number,
          category,
          source,
          source_url,
          save_count,
          like_count,
          created_at,
          books (
            id,
            title,
            author,
            cover_url,
            thumbnail_url
          )
        `)
        .eq('source', 'crawled') // Only get crawled quotes for Explore page

      // Order by created_at for non-random mode (random mode uses RPC)
      if (!random) {
        query = query.order('created_at', { ascending: false })
      }

      // Apply filters on quote columns (category, content)
      // Note: Filters on relation columns (books.author, books.title) are applied in-memory
      // because PostgREST doesn't support ilike on joined tables
      if (category && category !== 'all') {
        query = query.eq('category', category)
      }

      if (search) {
        const escapedSearch = escapeSqlPattern(search)
        query = query.ilike('content', `%${escapedSearch}%`)
      }

      // Get total count for pagination (with same filters applied)
      let countQuery = supabase
        .from('quotes')
        .select('*', { count: 'exact', head: true })
        .eq('source', 'crawled')

      // Apply same filters to count query
      if (category && category !== 'all') {
        countQuery = countQuery.eq('category', category)
      }
      if (search) {
        const escapedSearch = escapeSqlPattern(search)
        countQuery = countQuery.ilike('content', `%${escapedSearch}%`)
      }

      let { count, error: countError } = await countQuery

      if (countError) {
        console.error('Count query error:', countError)
        throw countError
      }

      let finalQuotes = []

      if (random) {
        // Use PostgreSQL RPC for true random selection with book diversity
        // RPC handles: true randomness, book diversity, and filtering on joined fields
        const { data: randomQuotes, error: rpcError } = await supabase.rpc(
          'get_random_explore_quotes',
          {
            p_limit: limit,
            p_category: category && category !== 'all' ? category : null,
            p_content_search: search || null,
            p_author_search: authorSearch || (author && author !== 'all' ? author : null),
            p_book_search: bookSearch || null,
            p_diverse_books: true
          }
        )

        if (rpcError) {
          console.error('RPC error:', rpcError)
          throw rpcError
        }

        // Transform RPC result to match expected format
        finalQuotes = (randomQuotes || []).map(q => ({
          id: q.id,
          content: q.content,
          page_number: q.page_number,
          category: q.category,
          save_count: q.save_count,
          like_count: q.like_count,
          created_at: q.created_at,
          books: {
            id: q.book_id,
            title: q.book_title,
            author: q.book_author,
            cover_url: q.book_cover_url,
            thumbnail_url: q.book_thumbnail_url
          }
        }))
      } else {
        // Check if we need in-memory filtering for book/author (PostgREST can't filter on joined tables)
        const needsInMemoryFilter = authorSearch || bookSearch || (author && author !== 'all')

        if (needsInMemoryFilter) {
          // Fetch larger pool when filtering on joined fields, then paginate filtered results
          const poolSize = Math.min(500, count || 500)

          let poolQuery = supabase
            .from('quotes')
            .select(`
              id,
              content,
              page_number,
              category,
              source,
              source_url,
              save_count,
              like_count,
              created_at,
              books (
                id,
                title,
                author,
                cover_url,
                thumbnail_url
              )
            `)
            .eq('source', 'crawled')
            .order('created_at', { ascending: false })

          // Apply category and content filters at DB level
          if (category && category !== 'all') {
            poolQuery = poolQuery.eq('category', category)
          }
          if (search) {
            const escapedSearch = escapeSqlPattern(search)
            poolQuery = poolQuery.ilike('content', `%${escapedSearch}%`)
          }

          const { data: pool, error: poolError } = await poolQuery.limit(poolSize)

          if (poolError) {
            console.error('Pool query error:', poolError)
            throw poolError
          }

          // Apply book/author filters in memory
          let filtered = pool || []
          if (author && author !== 'all') {
            filtered = filtered.filter(q => q.books?.author === author)
          }
          if (authorSearch) {
            const lowerSearch = authorSearch.toLowerCase()
            filtered = filtered.filter(q =>
              q.books?.author?.toLowerCase().includes(lowerSearch)
            )
          }
          if (bookSearch) {
            const lowerSearch = bookSearch.toLowerCase()
            filtered = filtered.filter(q =>
              q.books?.title?.toLowerCase().includes(lowerSearch)
            )
          }

          // Manual pagination on filtered results
          const offset = (page - 1) * limit
          finalQuotes = filtered.slice(offset, offset + limit)

          // Override count with filtered count for accurate pagination
          // This will be used in response below
          count = filtered.length
        } else {
          // Regular pagination (no book/author filters)
          const offset = (page - 1) * limit
          const { data: quotes, error: queryError } = await query
            .range(offset, offset + limit - 1)

          if (queryError) {
            console.error('Data query error:', queryError)
            throw queryError
          }

          finalQuotes = quotes || []
        }
      }

      // Transform to match expected format (for backward compatibility)
      const transformedQuotes = finalQuotes.map(q => ({
        id: q.id,
        content: q.content,
        author: q.books?.author,
        book_title: q.books?.title,
        book_cover_url: q.books?.cover_url || q.books?.thumbnail_url,
        category: q.category,
        page_number: q.page_number,
        save_count: q.save_count,
        like_count: q.like_count,
        created_at: q.created_at,
        // Keep book data for components that need it
        books: q.books
      }))

      const totalPages = Math.ceil((count || 0) / limit)

      if (process.env.NODE_ENV === 'development') {
        console.log(`Successfully fetched ${transformedQuotes?.length || 0} quotes from database (total: ${count})`)
      }

      return NextResponse.json({
        quotes: transformedQuotes,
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
        const supabase = createServiceClient()
        const { data: quotes, error } = await supabase
          .from('quotes')
          .select('category')
          .eq('source', 'crawled')
          .not('category', 'is', null)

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
        const supabase = createServiceClient()
        // Get unique authors from books that have crawled quotes
        const { data: quotes, error } = await supabase
          .from('quotes')
          .select('books(author)')
          .eq('source', 'crawled')

        if (error) {
          console.error('Authors query error:', error)
          return Response.json({ authors: [] })
        }

        const uniqueAuthors = [...new Set(quotes?.map(quote => quote.books?.author).filter(Boolean))] || []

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
