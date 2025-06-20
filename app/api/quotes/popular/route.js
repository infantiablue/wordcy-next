export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const page = searchParams.get('page') || '1'
  const limit = searchParams.get('limit') || '20'
  
  try {
    const response = await fetch(
      `https://api.quotable.io/quotes?page=${page}&limit=${limit}&minLength=60&maxLength=300`,
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    )
    
    if (!response.ok) {
      throw new Error('Failed to fetch quotes')
    }
    
    const data = await response.json()
    
    // Transform the data to match our expected format
    const transformedData = {
      quotes: data.results.map(quote => ({
        id: quote._id,
        content: quote.content,
        author: quote.author,
        book: quote.tags?.[0] || 'Unknown',
        tags: quote.tags || [],
        length: quote.length
      })),
      totalCount: data.totalCount,
      page: data.page,
      totalPages: data.totalPages
    }
    
    return Response.json(transformedData)
  } catch (error) {
    console.error('Error fetching popular quotes:', error)
    
    // Return fallback data
    return Response.json({
      quotes: [
        {
          id: 'fallback-1',
          content: 'The only way to do great work is to love what you do.',
          author: 'Steve Jobs',
          book: 'Unknown',
          tags: ['motivation'],
          length: 52
        },
        {
          id: 'fallback-2',
          content: 'In the middle of difficulty lies opportunity.',
          author: 'Albert Einstein',
          book: 'Unknown',
          tags: ['opportunity'],
          length: 46
        },
        {
          id: 'fallback-3',
          content: 'Life is what happens when you\'re busy making other plans.',
          author: 'John Lennon',
          book: 'Unknown',
          tags: ['life'],
          length: 58
        },
        {
          id: 'fallback-4',
          content: 'The future belongs to those who believe in the beauty of their dreams.',
          author: 'Eleanor Roosevelt',
          book: 'Unknown',
          tags: ['dreams'],
          length: 70
        }
      ],
      totalCount: 4,
      page: 1,
      totalPages: 1
    })
  }
}