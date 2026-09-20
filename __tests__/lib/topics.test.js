import { selectFeaturedTopicQuotes } from '@/lib/queries/topics'

describe('selectFeaturedTopicQuotes', () => {
  test('prioritizes saves while keeping quote content and books distinct', () => {
    const quotes = [
      { id: 'one', content: 'Same quote.', save_count: 1, like_count: 1, books: { id: 'a', title: 'A', author: 'One' } },
      { id: 'two', content: 'Same quote!', save_count: 9, like_count: 9, books: { id: 'b', title: 'B', author: 'Two' } },
      { id: 'three', content: 'Different from B.', save_count: 8, like_count: 1, books: { id: 'b', title: 'B', author: 'Two' } },
      { id: 'four', content: 'A distinct saved quote.', save_count: 7, like_count: 2, books: { id: 'c', title: 'C', author: 'Three' } },
      { id: 'five', content: 'Another distinct quote.', save_count: 6, like_count: 3, books: { id: 'd', title: 'D', author: 'Four' } },
    ]

    expect(selectFeaturedTopicQuotes(quotes).map((quote) => quote.id)).toEqual(['two', 'four', 'five'])
  })
})
