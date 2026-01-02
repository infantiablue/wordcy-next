import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'

export const dynamic = 'force-dynamic'
export const revalidate = 60

function cacheHeaders(seconds = 60, smax = 300) {
  return {
    'Cache-Control': `public, max-age=${seconds}, s-maxage=${smax}, stale-while-revalidate=600`,
  }
}

// Fisher-Yates shuffle for unbiased randomness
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
    const limit = parseInt(searchParams.get('limit') || '10')
    const random = searchParams.get('random') === 'true'

    const supabase = createServiceClient()
    
    // Build the query to get public quotes with book and user info
    let query = supabase
      .from('quotes')
      .select(`
        id,
        content,
        page_number,
        created_at,
        user_id,
        books!inner (
          id,
          title,
          author,
          cover_url,
          thumbnail_url
        )
      `)
      .eq('is_public', true)
      .order('created_at', { ascending: false })

    // If random is requested, we'll fetch more and pick randomly
    if (random) {
      const { data: allQuotes, error } = await query.limit(50)
      
      if (error) {
        console.error('Error fetching public quotes:', error)
        return NextResponse.json({ 
          quotes: [],
          totalCount: 0,
          message: 'No public quotes available'
        }, { headers: cacheHeaders() })
      }

      if (!allQuotes || allQuotes.length === 0) {
        return Response.json({
          quotes: [],
          totalCount: 0,
          page: 1,
          totalPages: 1,
          mode: 'random'
        })
      }

      // Get user profiles for all quotes
      const userIds = [...new Set(allQuotes.map(q => q.user_id))]
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, username, avatar_url')
        .in('id', userIds)

      const profilesMap = new Map(profiles?.map(p => [p.id, p]) || [])

      // Randomly select quotes using Fisher-Yates shuffle
      const selectedQuotes = shuffleArray(allQuotes).slice(0, limit)
      
      return NextResponse.json({
        quotes: selectedQuotes.map(quote => {
          const profile = profilesMap.get(quote.user_id)
          return {
            id: quote.id,
            content: quote.content,
            page_number: quote.page_number,
            created_at: quote.created_at,
            book_title: quote.books.title,
            book_author: quote.books.author,
            book_cover_url: quote.books.cover_url || quote.books.thumbnail_url,
            username: profile?.username || 'Unknown User',
            user_avatar: profile?.avatar_url,
            user_id: quote.user_id
          }
        }),
        totalCount: allQuotes.length,
        page: 1,
        totalPages: 1,
        mode: 'random'
      }, { headers: cacheHeaders() })
    }

    // Regular pagination
    const offset = (page - 1) * limit
    
    // Get total count
    const { count, error: countError } = await supabase
      .from('quotes')
      .select('*', { count: 'exact', head: true })
      .eq('is_public', true)

    if (countError) {
      console.error('Error counting public quotes:', countError)
    }

    // Get paginated results
    const { data: quotes, error } = await query
      .range(offset, offset + limit - 1)

    if (error) {
      console.error('Error fetching public quotes:', error)
      return NextResponse.json({ 
        quotes: [],
        totalCount: 0,
        message: 'No public quotes available'
      }, { headers: cacheHeaders() })
    }

    const totalPages = Math.ceil((count || 0) / limit)

    if (!quotes || quotes.length === 0) {
      return NextResponse.json({
        quotes: [],
        totalCount: count || 0,
        page,
        totalPages,
        hasMore: false,
        mode: 'database'
      }, { headers: cacheHeaders() })
    }

    // Get user profiles for all quotes
    const userIds = [...new Set(quotes.map(q => q.user_id))]
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, username, avatar_url')
      .in('id', userIds)

    const profilesMap = new Map(profiles?.map(p => [p.id, p]) || [])

    return NextResponse.json({
      quotes: quotes.map(quote => {
        const profile = profilesMap.get(quote.user_id)
        return {
          id: quote.id,
          content: quote.content,
          page_number: quote.page_number,
          created_at: quote.created_at,
          book_title: quote.books.title,
          book_author: quote.books.author,
          book_cover_url: quote.books.cover_url || quote.books.thumbnail_url,
          username: profile?.username || 'Unknown User',
          user_avatar: profile?.avatar_url,
          user_id: quote.user_id
        }
      }),
      totalCount: count || 0,
      page,
      totalPages,
      hasMore: page < totalPages,
      mode: 'database'
    }, { headers: cacheHeaders() })

  } catch (error) {
    console.error('Public quotes API error:', error)
    return NextResponse.json({ 
      error: 'Internal server error',
      quotes: [],
      totalCount: 0
    }, { status: 500, headers: cacheHeaders(0, 0) })
  }
}
