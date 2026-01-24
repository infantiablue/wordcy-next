import Link from 'next/link'
import Image from 'next/image'
import { cache } from 'react'
import { createServiceClient } from '@/lib/supabase/service'
import { getAllBooks } from '@/lib/queries/books'
import { generateBooksIndexMetadata } from '@/lib/seo/metadata'
import { generateCollectionSchema, generateBreadcrumbSchema, getTopItemsForSchema } from '@/lib/seo/schemas'
import { getBooksIndexBreadcrumbs } from '@/lib/seo/breadcrumbs'
import { Breadcrumbs } from '@/components/seo/breadcrumbs'
import { getBookCoverUrl } from '@/lib/utils'
import { BASE_URL } from '@/lib/constants'

// ISR: Revalidate every 24 hours
export const revalidate = 86400

// Cached data fetch
const getBooks = cache(async () => {
  const supabase = createServiceClient()
  return getAllBooks(supabase)
})

export async function generateMetadata() {
  const books = await getBooks()
  return generateBooksIndexMetadata(books.length)
}

export default async function BooksIndexPage() {
  const books = await getBooks()
  const breadcrumbs = getBooksIndexBreadcrumbs()

  // Group books by first letter of title
  const groupedBooks = books.reduce((acc, book) => {
    // Skip leading punctuation and articles (A, An, The) for sorting
    const titleForSort = book.title
      .replace(/^["'\[\(]+/, '') // Strip leading quotes, brackets, parentheses
      .replace(/^(A |An |The )/i, '')
    let firstLetter = titleForSort[0]?.toUpperCase() || '#'

    // Group all digits under "0-9"
    if (/\d/.test(firstLetter)) {
      firstLetter = '0-9'
    }

    if (!acc[firstLetter]) {
      acc[firstLetter] = []
    }
    acc[firstLetter].push(book)
    return acc
  }, {})

  // Sort letters, ensuring "0-9" comes first if present
  const letters = Object.keys(groupedBooks).sort((a, b) => {
    if (a === '0-9') return -1
    if (b === '0-9') return 1
    return a.localeCompare(b)
  })

  // Prepare first 10 books for itemListElement (sorted by quote count)
  const topBooks = getTopItemsForSchema(books, {
    nameKey: 'title',
    slugKey: 'slug',
    urlPrefix: '/book/',
  })

  // JSON-LD schemas
  const collectionSchema = generateCollectionSchema({
    name: 'Books',
    description: `Browse quotes from ${books.length} books`,
    url: `${BASE_URL}/books-browse`,
    itemCount: books.length,
    items: topBooks,
    itemType: 'Book',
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
          <div className="max-w-5xl mx-auto">
            <Breadcrumbs items={breadcrumbs} />

            {/* Header */}
            <header className="mb-8">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Browse Books
              </h1>
              <p className="text-gray-700 dark:text-gray-300">
                Explore quotes from {books.length} books. Click on a book to see all its quotes.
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

            {/* Books Grid */}
            <div className="space-y-12">
              {letters.map((letter) => (
                <section key={letter} id={letter}>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 sticky top-0 bg-gray-50 dark:bg-gray-900 py-2">
                    {letter}
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {groupedBooks[letter].map((book) => {
                      const coverUrl = getBookCoverUrl(book)

                      return (
                        <Link
                          key={book.id}
                          href={`/book/${book.slug}`}
                          className="block bg-white dark:bg-gray-800 rounded-lg p-3 hover:shadow-md transition-shadow"
                        >
                          {coverUrl ? (
                            <Image
                              src={coverUrl}
                              alt={book.title}
                              width={120}
                              height={180}
                              className="mx-auto mb-2 rounded shadow-sm object-cover"
                              style={{ width: 120, height: 180 }}
                            />
                          ) : (
                            <div
                              className="mx-auto mb-2 bg-gradient-to-br from-amber-500 to-orange-600 rounded flex items-center justify-center"
                              style={{ width: 120, height: 180 }}
                            >
                              <span className="text-3xl text-white">📖</span>
                            </div>
                          )}
                          <h3 className="text-sm font-medium text-gray-900 dark:text-white line-clamp-2 text-center">
                            {book.title}
                          </h3>
                          <p className="text-xs text-gray-600 dark:text-gray-400 text-center mt-1 line-clamp-1">
                            {book.author}
                          </p>
                          <p className="text-xs text-amber-700 dark:text-amber-300 text-center mt-1">
                            {book.quoteCount} quote{book.quoteCount !== 1 ? 's' : ''}
                          </p>
                        </Link>
                      )
                    })}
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
