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

// Sample quotes for demo (replace with database once tables are created)
// Mix of null URLs (CSS covers) and placeholder.com images (always work)
const SAMPLE_CRAWLED_QUOTES = [
  {
    id: '1',
    content: "The only way to do great work is to love what you do.",
    author: "Steve Jobs",
    book_title: "Steve Jobs",
    category: "Biography",
    book_cover_url: "https://picsum.photos/200/300?random=1", // Working placeholder
    created_at: new Date().toISOString()
  },
  {
    id: '2',
    content: "Be proactive. Take responsibility for your life.",
    author: "Stephen R. Covey",
    book_title: "The 7 Habits of Highly Effective People",
    category: "Business",
    book_cover_url: null, // Will use CSS-generated cover
    created_at: new Date().toISOString()
  },
  {
    id: '3',
    content: "Whatever the mind can conceive and believe, it can achieve.",
    author: "Napoleon Hill",
    book_title: "Think and Grow Rich",
    category: "Business",
    book_cover_url: "https://picsum.photos/200/300?random=3", // Working placeholder
    created_at: new Date().toISOString()
  },
  {
    id: '4',
    content: "Good is the enemy of great.",
    author: "Jim Collins",
    book_title: "Good to Great",
    category: "Business",
    book_cover_url: null, // Will use CSS-generated cover
    created_at: new Date().toISOString()
  },
  {
    id: '5',
    content: "The only way to win is to learn faster than anyone else.",
    author: "Eric Ries",
    book_title: "The Lean Startup",
    category: "Business",
    book_cover_url: "https://picsum.photos/200/300?random=5", // Working placeholder
    created_at: new Date().toISOString()
  },
  {
    id: '6',
    content: "Focus on being productive instead of busy.",
    author: "Tim Ferriss",
    book_title: "The 4-Hour Workweek",
    category: "Business",
    book_cover_url: null, // Will use CSS-generated cover
    created_at: new Date().toISOString()
  },
  {
    id: '7',
    content: "It is not the strongest of the species that survives, nor the most intelligent, but the one most responsive to change.",
    author: "Charles Darwin",
    book_title: "On the Origin of Species",
    category: "Science",
    book_cover_url: "https://picsum.photos/200/300?random=7", // Working placeholder
    created_at: new Date().toISOString()
  },
  {
    id: '8',
    content: "Two things are infinite: the universe and human stupidity; and I'm not sure about the universe.",
    author: "Albert Einstein",
    book_title: "The Ultimate Quotable Einstein",
    category: "Science",
    book_cover_url: null, // Will use CSS-generated cover
    created_at: new Date().toISOString()
  },
  {
    id: '9',
    content: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.",
    author: "Aristotle",
    book_title: "Nicomachean Ethics",
    category: "Philosophy",
    book_cover_url: "https://picsum.photos/200/300?random=9", // Working placeholder
    created_at: new Date().toISOString()
  },
  {
    id: '10',
    content: "The unexamined life is not worth living.",
    author: "Plato",
    book_title: "The Republic",
    category: "Philosophy",
    book_cover_url: null, // Will use CSS-generated cover
    created_at: new Date().toISOString()
  }
]

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '12')
    const category = searchParams.get('category')
    const search = searchParams.get('search')
    const author = searchParams.get('author')
    const random = searchParams.get('random') === 'true'

    // Special flag to force sample data for demo (when tables don't exist)
    const forceDemo = searchParams.get('demo') === 'true'
    
    if (forceDemo) {
      console.log('Demo mode forced, using sample data')
      let filteredQuotes = [...SAMPLE_CRAWLED_QUOTES]

      // Apply filters
      if (category && category !== 'all') {
        filteredQuotes = filteredQuotes.filter(quote => quote.category === category)
      }

      if (author && author !== 'all') {
        filteredQuotes = filteredQuotes.filter(quote => quote.author === author)
      }

      if (search) {
        const searchLower = search.toLowerCase()
        filteredQuotes = filteredQuotes.filter(quote => 
          quote.content.toLowerCase().includes(searchLower) ||
          quote.book_title.toLowerCase().includes(searchLower) ||
          quote.author.toLowerCase().includes(searchLower)
        )
      }

      // Apply random sorting if requested
      if (random) {
        filteredQuotes = filteredQuotes.sort(() => Math.random() - 0.5)
      }

      // Apply pagination
      const offset = (page - 1) * limit
      const paginatedQuotes = filteredQuotes.slice(offset, offset + limit)
      const totalPages = Math.ceil(filteredQuotes.length / limit)

      return NextResponse.json({
        quotes: paginatedQuotes,
        totalCount: filteredQuotes.length,
        page,
        totalPages,
        hasMore: page < totalPages,
        mode: 'demo'
      }, { headers: cacheHeaders({ random }) })
    }

    // Try to get data from database, but handle the case where tables might not exist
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

      // Apply random sorting to the fetched quotes if requested
      if (random && finalQuotes.length > 0) {
        finalQuotes = finalQuotes.sort(() => Math.random() - 0.5)
      }

      const totalPages = Math.ceil((count || 0) / limit)

      console.log(`Successfully fetched ${finalQuotes?.length || 0} quotes from database (total: ${count})`)
      
      // Return actual database results
      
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
      
      // If tables don't exist, return empty result (not sample data)
      console.log('Database not available, returning empty result')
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
    const { action, quoteId, userEmail } = body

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
        console.log(`Fetched ${uniqueCategories.length} categories from database`)
        
        // Return actual database categories
        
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
        console.log(`Fetched ${uniqueAuthors.length} authors from database`)
        
        // Return actual database authors
        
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
