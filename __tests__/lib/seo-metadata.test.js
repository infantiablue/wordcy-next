import {
  generateAuthorMetadata,
  generateBookMetadata,
  generateQuoteMetadata,
  truncateDescription,
} from '@/lib/seo/metadata'
import {
  generateSitemapIndexXml,
  generateSitemapXml,
  generateStaticSitemapEntries,
} from '@/lib/seo/sitemap-utils'
import { getTopicSeoContent } from '@/lib/seo/topic-mapping'

describe('SEO output', () => {
  test('generates a real sitemap index without auth pages in the static sitemap', () => {
    const xml = generateSitemapIndexXml(['/sitemap-static.xml', '/sitemap-books.xml'])

    expect(xml).toContain('<sitemapindex')
    expect(xml).toContain('<loc>https://wordcy.com/sitemap-books.xml</loc>')
    expect(xml).not.toContain('<urlset')
    expect(generateStaticSitemapEntries().map((entry) => entry.url)).not.toEqual(
      expect.arrayContaining(['https://wordcy.com/auth/login', 'https://wordcy.com/auth/signup'])
    )
  })

  test('keeps generated metadata concise and grammatically correct', () => {
    const author = generateAuthorMetadata({
      name: 'Ursula K. Le Guin',
      slug: 'ursula-k-le-guin',
      totalQuotes: 1,
      totalBooks: 1,
    })
    const book = generateBookMetadata({
      title: '"The Dispossessed"',
      author: 'Ursula K. Le Guin',
      slug: 'the-dispossessed-guin',
      totalQuotes: 1,
    })

    expect(author.title).toBe('Ursula K. Le Guin Quotes - 1 Inspiring Quote')
    expect(author.description).toContain('1 book')
    expect(book.title).toBe('"The Dispossessed" by Ursula K. Le Guin - 1 Quote')
    const truncated = truncateDescription('word '.repeat(50))
    expect(truncated.length).toBeLessThanOrEqual(160)
    expect(truncated).toMatch(/word…$/)
  })

  test('leaves the site suffix to the root title template and omits synthetic static lastmod values', () => {
    expect(getTopicSeoContent({ slug: 'self-discovery', name: 'Self-Discovery' }).h1Title)
      .toBe('Self-Discovery Quotes for Finding Yourself')
    expect(getTopicSeoContent({ slug: 'self-discovery', name: 'Self-Discovery' }).metaTitle)
      .toBe('Quotes About Self-Discovery & Finding Yourself')
    expect(getTopicSeoContent({ slug: 'self-discovery', name: 'Self-Discovery' }).editorialIntro)
      .toContain('identity, purpose, change, and solitude')
    expect(getTopicSeoContent({ slug: 'self-discovery', name: 'Self-Discovery' }).editorialSections)
      .toHaveLength(1)

    expect(generateSitemapXml(generateStaticSitemapEntries())).not.toContain('<lastmod>')
  })

  test('keeps quote metadata concise and promotes saving quotes', () => {
    const metadata = generateQuoteMetadata({
      content: 'When people have the freedom to choose, they choose wrong, every single time.',
      books: { author: 'Lois Lowry', title: 'The Giver' },
    })

    expect(metadata.pageTitle.length).toBeLessThanOrEqual(60)
    expect(metadata.openGraphTitle.length).toBeLessThanOrEqual(60)
    expect(metadata.twitterTitle.length).toBeLessThanOrEqual(70)
    expect(metadata.description.length).toBeLessThanOrEqual(160)
    expect(metadata.openGraphDescription.length).toBeLessThanOrEqual(120)
    expect(metadata.openGraphDescription).toContain('Save this quote')
  })
})
