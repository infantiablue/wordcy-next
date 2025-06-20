// Using server-side API routes to avoid CORS issues
// Routes call quotable.io API from the server

export async function getPopularQuotes(page = 1, limit = 20) {
  try {
    const response = await fetch(
      `/api/quotes/popular?page=${page}&limit=${limit}`,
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
    return data
  } catch (error) {
    console.error('Error fetching popular quotes:', error)
    return {
      quotes: [],
      totalCount: 0,
      page: 1,
      totalPages: 1
    }
  }
}

export async function searchQuotes(query, page = 1, limit = 20) {
  try {
    const response = await fetch(
      `/api/quotes/search?query=${encodeURIComponent(query)}&page=${page}&limit=${limit}`,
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
    return data
  } catch (error) {
    console.error('Error searching quotes:', error)
    return {
      quotes: [],
      totalCount: 0,
      page: 1,
      totalPages: 1
    }
  }
}

export async function getQuotesByAuthor(author, page = 1, limit = 20) {
  try {
    const response = await fetch(
      `/api/quotes/search?query=author:"${encodeURIComponent(author)}"&page=${page}&limit=${limit}`,
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    )
    
    if (!response.ok) {
      throw new Error('Failed to fetch quotes by author')
    }
    
    const data = await response.json()
    return data
  } catch (error) {
    console.error('Error fetching quotes by author:', error)
    return {
      quotes: [],
      totalCount: 0,
      page: 1,
      totalPages: 1
    }
  }
}