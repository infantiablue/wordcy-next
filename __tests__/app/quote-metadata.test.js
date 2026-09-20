import { generateMetadata } from '@/app/(main)/q/[id]/page'
import { fetchQuoteById } from '@/lib/queries/quotes'

jest.mock('@/lib/supabase/server', () => ({ createClient: jest.fn() }))
jest.mock('@/lib/queries/quotes', () => ({ fetchQuoteById: jest.fn() }))
jest.mock('next/navigation', () => ({ notFound: jest.fn(), redirect: jest.fn() }))

const quote = {
  content: 'A memorable passage.',
  books: { author: 'Author', title: 'Book' },
}

test('noindexes imported quotes while retaining original quotes as indexable', async () => {
  fetchQuoteById.mockResolvedValueOnce({ ...quote, source: 'crawled' })
  expect((await generateMetadata({ params: Promise.resolve({ id: 'crawled' }) })).robots)
    .toEqual({ index: false, follow: true })

  fetchQuoteById.mockResolvedValueOnce({ ...quote, source: 'user' })
  expect((await generateMetadata({ params: Promise.resolve({ id: 'user' }) })).robots).toBeUndefined()
})
