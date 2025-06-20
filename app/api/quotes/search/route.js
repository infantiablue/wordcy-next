export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get('query') || ''
  const page = searchParams.get('page') || '1'
  const limit = searchParams.get('limit') || '20'
  
  if (!query) {
    return Response.json({
      quotes: [],
      totalCount: 0,
      page: 1,
      totalPages: 1
    })
  }
  
  try {
    const response = await fetch(
      `https://api.quotable.io/quotes?page=${page}&limit=${limit}&query=${encodeURIComponent(query)}`,
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    )
    
    if (!response.ok) {
      throw new Error('Failed to search quotes')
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
    console.error('Error searching quotes:', error)
    
    // Return empty results for search errors
    return Response.json({
      quotes: [],
      totalCount: 0,
      page: 1,
      totalPages: 1
    })
  }
}