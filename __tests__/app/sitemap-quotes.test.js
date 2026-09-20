import { GET } from '@/app/(main)/sitemap-quotes.xml/route'
import { createServiceClient } from '@/lib/supabase/service'

jest.mock('@/lib/supabase/service', () => ({
  createServiceClient: jest.fn(),
}))

global.Response = class {
  constructor(body, init = {}) {
    this.body = body
    this.status = init.status || 200
  }

  async text() {
    return this.body
  }
}

function createSupabaseMock(pages) {
  const ranges = []
  const filters = []

  return {
    ranges,
    filters,
    from: () => {
      const query = {
        select: () => query,
        eq: (column, value) => {
          filters.push([column, value])
          return query
        },
        order: () => query,
        range: async (from, to) => {
          ranges.push([from, to])
          return { data: pages[ranges.length - 1], error: null }
        },
      }
      return query
    },
  }
}

test('paginates every indexable quote beyond Supabase\'s default response cap', async () => {
  const firstPage = Array.from({ length: 1000 }, (_, index) => ({
    id: `quote-${index}`,
    updated_at: '2026-01-01T00:00:00.000Z',
  }))
  const supabase = createSupabaseMock([firstPage, [{ id: 'quote-1000', updated_at: '2026-01-01T00:00:00.000Z' }]])
  createServiceClient.mockReturnValue(supabase)

  const response = await GET()
  const xml = await response.text()

  expect(response.status).toBe(200)
  expect(supabase.ranges).toEqual([[0, 999], [1000, 1999]])
  expect(supabase.filters).toEqual(expect.arrayContaining([
    ['is_public', true],
    ['source', 'user'],
  ]))
  expect(xml.match(/<url>/g)).toHaveLength(1001)
})
