import { fetchQuoteById } from '@/lib/queries/quotes'

function createSupabaseMock({ quote = null, quoteError = null, redirect = null, redirectError = null } = {}) {
  return {
    from(table) {
      const result = table === 'quotes'
        ? { data: quote, error: quoteError }
        : { data: redirect, error: redirectError }

      const query = {
        select: () => query,
        eq: () => query,
        or: () => query,
        single: async () => result,
      }
      return query
    },
  }
}

describe('fetchQuoteById', () => {
  test('returns null only when both the quote and its legacy redirect are missing', async () => {
    await expect(fetchQuoteById(createSupabaseMock(), 'missing-id')).resolves.toBeNull()
  })

  test('keeps legacy quote redirects available', async () => {
    await expect(
      fetchQuoteById(createSupabaseMock({ redirect: { new_id: 'new-id' } }), 'old-id')
    ).resolves.toEqual({ redirect: '/q/new-id', newId: 'new-id' })
  })

  test('does not convert database failures into missing quotes', async () => {
    const error = { code: '42P01', message: 'relation unavailable' }
    await expect(
      fetchQuoteById(createSupabaseMock({ quoteError: error }), 'quote-id')
    ).rejects.toEqual(error)
  })
})
