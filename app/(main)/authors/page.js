import Link from 'next/link'
import { cache } from 'react'
import { createServiceClient } from '@/lib/supabase/service'
import { getAllAuthors } from '@/lib/queries/authors'
import { generateAuthorsIndexMetadata } from '@/lib/seo/metadata'
import { generateCollectionSchema, generateBreadcrumbSchema, getTopItemsForSchema } from '@/lib/seo/schemas'
import { getAuthorsIndexBreadcrumbs } from '@/lib/seo/breadcrumbs'
import { Breadcrumbs } from '@/components/seo/breadcrumbs'
import { BASE_URL } from '@/lib/constants'

// ISR: Revalidate every 24 hours
export const revalidate = 86400

// Cached data fetch
const getAuthors = cache(async () => {
  const supabase = createServiceClient()
  return getAllAuthors(supabase)
})

export async function generateMetadata() {
  const authors = await getAuthors()
  return generateAuthorsIndexMetadata(authors.length)
}

export default async function AuthorsIndexPage() {
  const authors = await getAuthors()
  const breadcrumbs = getAuthorsIndexBreadcrumbs()

  // Group authors by first letter
  const groupedAuthors = authors.reduce((acc, author) => {
    let firstLetter = author.name[0]?.toUpperCase() || '#'

    // Group all digits under "0-9"
    if (/\d/.test(firstLetter)) {
      firstLetter = '0-9'
    }

    if (!acc[firstLetter]) {
      acc[firstLetter] = []
    }
    acc[firstLetter].push(author)
    return acc
  }, {})

  // Sort letters, ensuring "0-9" comes first if present
  const letters = Object.keys(groupedAuthors).sort((a, b) => {
    if (a === '0-9') return -1
    if (b === '0-9') return 1
    return a.localeCompare(b)
  })

  // Prepare first 10 authors for itemListElement (sorted by quote count)
  const topAuthors = getTopItemsForSchema(authors, {
    nameKey: 'name',
    slugKey: 'slug',
    urlPrefix: '/author/',
  })

  // JSON-LD schemas
  const collectionSchema = generateCollectionSchema({
    name: 'Authors',
    description: `Browse quotes from ${authors.length} authors`,
    url: `${BASE_URL}/authors`,
    itemCount: authors.length,
    items: topAuthors,
    itemType: 'Person',
  })

  const breadcrumbSchema = generateBreadcrumbSchema(
    breadcrumbs.map((b) => ({ name: b.name, url: b.url }))
  )

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <div className="min-h-screen">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <Breadcrumbs items={breadcrumbs} />

            {/* Header */}
            <header className="mb-8">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Browse Authors
              </h1>
              <p className="text-gray-700 dark:text-gray-300">
                Explore quotes from {authors.length} authors. Click on an author to see their books and quotes.
              </p>
            </header>

            {/* Letter Navigation */}
            <nav className="mb-8 flex flex-wrap gap-2" aria-label="Alphabet navigation">
              {letters.map((letter) => (
                <a
                  key={letter}
                  href={`#${letter}`}
                  className="w-8 h-8 flex items-center justify-center rounded bg-white dark:bg-gray-800 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-gray-700 font-medium text-sm shadow-sm"
                >
                  {letter}
                </a>
              ))}
            </nav>

            {/* Authors List */}
            <div className="space-y-8">
              {letters.map((letter) => (
                <section key={letter} id={letter}>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 sticky top-0 bg-gray-50 dark:bg-gray-900 py-2">
                    {letter}
                  </h2>
                  <div className="grid gap-3">
                    {groupedAuthors[letter].map((author) => (
                      <Link
                        key={author.slug}
                        href={`/author/${author.slug}`}
                        className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm hover:shadow-md transition-shadow"
                      >
                        <div>
                          <h3 className="font-medium text-gray-900 dark:text-white">
                            {author.name}
                          </h3>
                          <p className="text-sm text-gray-700 dark:text-gray-300">
                            {author.bookCount} book{author.bookCount !== 1 ? 's' : ''}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-amber-700 dark:text-amber-300 font-semibold">
                            {author.quoteCount}
                          </span>
                          <p className="text-xs text-gray-500 dark:text-gray-400">quotes</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
