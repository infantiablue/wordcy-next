import ShareButton from "@/components/share-button";
import { LikeButton } from "@/components/like-button";
import { SaveButton } from "@/components/save-button";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { BASE_URL } from "@/lib/constants";
import { fetchQuoteById } from "@/lib/queries/quotes";
import { createClient } from "@/lib/supabase/server";
import { getBookCoverUrl, getWordCount } from "@/lib/utils";
import { slugifyAuthor } from "@/lib/queries/authors";
import { slugifyBook } from "@/lib/queries/books";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

/**
 * Fetch quote data from unified quotes table
 * Wrapped with cache() to dedupe calls across generateMetadata and page render
 */
const getQuote = cache(async (id) => {
  const supabase = await createClient();
  return fetchQuoteById(supabase, id, { includeProfile: true });
});

/**
 * Generate dynamic metadata for OG tags and SEO
 */
export async function generateMetadata({ params }) {
  const { id } = await params;
  const result = await getQuote(id);

  if (!result || result.redirect) {
    return { title: "Quote not found" };
  }

  const quote = result;
  const truncatedQuote =
    quote.content.length > 100
      ? quote.content.substring(0, 97) + "..."
      : quote.content;

  return {
    title: `"${truncatedQuote}" - ${quote.books.author}`,
    description: `From "${quote.books.title}" by ${quote.books.author}`,
    alternates: {
      canonical: `${BASE_URL}/q/${id}`,
    },
    openGraph: {
      type: "article",
      title: `"${truncatedQuote}"`,
      description: `From "${quote.books.title}" by ${quote.books.author} | wordcy.com`,
      url: `${BASE_URL}/q/${id}`,
      images: [
        {
          url: `${BASE_URL}/api/og/quote?id=${id}`,
          width: 1200,
          height: 675,
          alt: quote.books.title,
          type: "image/png",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `"${truncatedQuote}"`,
      description: `From "${quote.books.title}" by ${quote.books.author}`,
      images: [`${BASE_URL}/api/og/quote?id=${id}`],
    },
  };
}

/**
 * Quote detail page - displays a single public quote
 */
export default async function QuoteDetailPage({ params }) {
  const { id } = await params;
  const result = await getQuote(id);

  // Handle redirect for old crawled_quotes URLs
  if (result?.redirect) {
    redirect(result.redirect);
  }

  if (!result) {
    notFound();
  }

  const quote = result;
  const coverUrl = getBookCoverUrl(quote.books);
  const authorSlug = slugifyAuthor(quote.books.author);
  const bookSlug = slugifyBook(quote.books.title, quote.books.author);

  // Truncate quote for breadcrumb display
  const truncatedQuote = quote.content.length > 30
    ? quote.content.substring(0, 27) + "..."
    : quote.content;

  // Breadcrumb items for navigation
  const breadcrumbItems = [
    { name: "Home", href: "/", url: BASE_URL },
    { name: quote.books.author, href: `/author/${authorSlug}`, url: `${BASE_URL}/author/${authorSlug}` },
    { name: quote.books.title, href: `/book/${bookSlug}`, url: `${BASE_URL}/book/${bookSlug}` },
    { name: `"${truncatedQuote}"`, href: `/q/${id}`, url: `${BASE_URL}/q/${id}` },
  ];

  // JSON-LD structured data for rich snippets
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Quotation",
    text: quote.content,
    author: {
      "@type": "Person",
      name: quote.books.author,
    },
    isPartOf: {
      "@type": "Book",
      name: quote.books.title,
      author: {
        "@type": "Person",
        name: quote.books.author,
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <div className="max-w-2xl w-full">
          {/* Breadcrumb Navigation */}
          <Breadcrumbs items={breadcrumbItems} />

          {/* Quote Card */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 md:p-12">
          {/* Book Cover */}
          <div className="flex justify-center mb-8">
            {coverUrl ? (
              <Image
                src={coverUrl}
                alt={quote.books.title}
                width={96}
                height={144}
                priority={true}
                className="w-24 h-36 object-cover rounded-lg shadow-lg"
              />
            ) : (
              <div className="w-24 h-36 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-3xl">📖</span>
              </div>
            )}
          </div>

          {/* Quote Content */}
          <blockquote className="text-xl md:text-2xl font-serif italic text-gray-800 dark:text-gray-100 text-center leading-relaxed mb-8">
            &ldquo;{quote.content}&rdquo;
          </blockquote>

          {/* Attribution */}
          <div className="text-center">
            <p className="text-lg font-semibold text-gray-700 dark:text-gray-300">
              —{" "}
              <Link
                href={`/author/${authorSlug}`}
                className="text-amber-700 dark:text-amber-300 hover:underline"
              >
                {quote.books.author}
              </Link>
            </p>
            <p className="text-gray-700 dark:text-gray-300 italic">
              <Link
                href={`/book/${bookSlug}`}
                className="hover:text-amber-700 dark:hover:text-amber-300 hover:underline"
              >
                {quote.books.title}
              </Link>
            </p>
          </div>

          {/* Quote Metadata & Actions */}
          <div className="border-t border-gray-200 dark:border-gray-700 pt-6 mt-8">
            <div className="flex items-center justify-between">
              {/* Left: Like + Save + Share */}
              <div className="flex items-center gap-3">
                <LikeButton
                  quoteId={quote.id}
                  initialCount={quote.like_count || 0}
                  initialLiked={false}
                  size="sm"
                />
                {/* Save button - unified icon + count */}
                <SaveButton
                  quoteId={quote.id}
                  initialCount={quote.save_count || 0}
                  size="sm"
                />
                {/* Share button */}
                <ShareButton
                  quote={quote}
                  book={quote.books}
                  quoteId={quote.id}
                  size="sm"
                />
              </div>
              {/* Right: Word count */}
              <div className="flex items-center gap-2 text-xs text-gray-400 dark:text-gray-500">
                <span>{getWordCount(quote.content)} words</span>
              </div>
            </div>
          </div>

          {/* Footer - different content based on quote source */}
          {quote.source === "user" && quote.profiles?.username ? (
            <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700 text-center">
              <p className="text-sm text-gray-700 dark:text-gray-300">
                Shared by{" "}
                <Link
                  href={`/u/${quote.profiles.username}`}
                  className="text-blue-600 dark:text-blue-400 hover:underline"
                >
                  @{quote.profiles.username}
                </Link>
              </p>
            </div>
          ) : quote.source === "crawled" ? (
            <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700 text-center">
              <p className="text-sm text-gray-700 dark:text-gray-300">
                From the Wordcy library
              </p>
            </div>
          ) : null}
        </div>

        {/* Related Links */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-sm">
          <Link
            href={`/author/${authorSlug}`}
            className="text-amber-700 dark:text-amber-300 hover:underline"
          >
            More by {quote.books.author}
          </Link>
          <span className="text-gray-300 dark:text-gray-600">|</span>
          <Link
            href={`/book/${bookSlug}`}
            className="text-amber-700 dark:text-amber-300 hover:underline"
          >
            More from this book
          </Link>
          <span className="text-gray-300 dark:text-gray-600">|</span>
          <Link
            href="/explore"
            className="text-amber-700 dark:text-amber-300 hover:underline"
          >
            Explore all quotes
          </Link>
        </div>
      </div>
      </div>
    </>
  );
}
