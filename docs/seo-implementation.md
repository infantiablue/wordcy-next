# SEO Implementation Documentation

This document provides a comprehensive overview of all SEO implementations in the Wordcy Next.js application.

---

## Table of Contents

1. [Metadata & Meta Tags](#1-metadata--meta-tags)
2. [Structured Data / JSON-LD Schemas](#2-structured-data--json-ld-schemas)
3. [Sitemaps](#3-sitemaps)
4. [Robots.txt](#4-robotstxt)
5. [Open Graph & Twitter Cards](#5-open-graph--twitter-cards)
6. [SEO Components](#6-seo-components)
7. [URL Structure & Slugs](#7-url-structure--slugs)
8. [Canonical URLs](#8-canonical-urls)
9. [Performance Optimizations](#9-performance-optimizations)
10. [Search Engine Notifications](#10-search-engine-notifications)
11. [ISR (Incremental Static Regeneration)](#11-isr-incremental-static-regeneration)
12. [Security & Crawler Management](#12-security--crawler-management)

---

## 1. Metadata & Meta Tags

### Root Layout Metadata

**File:** `app/layout.js`

```javascript
export const metadata = {
  title: {
    template: "%s | Wordcy",
    default: "Wordcy - Save Your Favorite Book Quotes"
  },
  description: "Discover, collect, and share your favorite quotes from books...",
  keywords: ["quotes", "books", "reading", "literature", "inspiration"],
  metadataBase: new URL("https://wordcy.com"),
  formatDetection: { email: false, address: false, telephone: false },
  verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
}
```

### Page-Specific Metadata Functions

**File:** `lib/seo/metadata.js`

| Function | Page | Title Format |
|----------|------|--------------|
| `generateAuthorMetadata(author)` | `/author/[slug]` | `"${name} Quotes - ${count} Inspiring Quotes"` |
| `generateBookMetadata(book)` | `/book/[slug]` | `"${title}" by ${author} - ${count} Quotes` |
| `generateAuthorsIndexMetadata(total)` | `/authors` | `"Browse Authors - ${total} Writers"` |
| `generateBooksIndexMetadata(total)` | `/books-browse` | `"Browse Books - ${total} Books"` |

### Page Examples

**Explore Page** (`app/(main)/explore/page.js`):
- Title: "Explore Quotes - Discover Book Wisdom"
- Keywords: quotes, book quotes, inspiring quotes, wisdom, literature

**Quote Detail Page** (`app/(main)/q/[id]/page.js`):
- Title: Dynamic - `"${truncatedQuote}" - ${author.name}`
- OG Image: Dynamic - `/api/og/quote?id=${id}`

**Zen Mode** (`app/(zen)/zen/layout.js`):
- Title: "Zen Mode"
- Description: "Immersive, distraction-free quote reading experience"
- Robots: index: true, follow: true

---

## 2. Structured Data / JSON-LD Schemas

### Schema Generator Functions

**File:** `lib/seo/schemas.js`

| Function | Schema Type | Usage |
|----------|-------------|-------|
| `generateAuthorSchema(author)` | Person | Author detail pages |
| `generateBookSchema(book)` | Book | Book detail pages |
| `generateBreadcrumbSchema(items)` | BreadcrumbList | All pages with navigation |
| `generateFAQSchema(faqs)` | FAQPage | FAQ sections |
| `generateCollectionSchema(options)` | CollectionPage + ItemList | Index pages |
| `generateQuotePageSchema(quote)` | WebPage + Quotation | Quote detail pages |

### Root Organization Schema

```javascript
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Wordcy",
  "url": "https://wordcy.com",
  "logo": "https://wordcy.com/logo.webp",
  "description": "Save, organize, and rediscover your favorite book quotes.",
  "sameAs": ["https://twitter.com/wordcyapp"]
}
```

### Dynamic FAQ Generators

- `generateAuthorFAQs(author)` - Questions about author's quotes, books, themes
- `generateBookFAQs(book)` - Questions about book's quotes, author

### CollectionPage with ItemList

Index pages include top 10 items for rich snippet eligibility:

```javascript
const schema = generateCollectionSchema({
  name: 'Authors',
  description: `Browse quotes from ${authors.length} authors`,
  url: `${BASE_URL}/authors`,
  itemCount: authors.length,
  items: getTopItemsForSchema(authors, {
    nameKey: 'name',
    slugKey: 'slug',
    urlPrefix: '/author/',
  }),
  itemType: 'Person',
})
```

---

## 3. Sitemaps

### Sitemap Architecture

**Index File:** `app/(main)/sitemap.js`

The sitemap uses an index architecture with 5 sub-sitemaps:

| Sitemap | Content | Revalidation |
|---------|---------|--------------|
| `sitemap-static.xml` | Static pages | 24 hours |
| `sitemap-authors.xml` | Author pages | 24 hours |
| `sitemap-books.xml` | Book pages | 24 hours |
| `sitemap-quotes.xml` | Quote pages | 1 hour |
| `sitemap-profiles.xml` | User profiles | 12 hours |

### Static Pages Configuration

**File:** `lib/seo/sitemap-utils.js`

```javascript
STATIC_PAGES = [
  { path: '/', changeFrequency: 'daily', priority: 1.0 },
  { path: '/explore', changeFrequency: 'daily', priority: 0.8 },
  { path: '/authors', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/books-browse', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/zen', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/privacy', changeFrequency: 'monthly', priority: 0.4 },
  { path: '/terms', changeFrequency: 'monthly', priority: 0.4 },
]
```

### Dynamic Change Frequency

Based on content age:
- **< 7 days:** daily
- **7-30 days:** weekly
- **> 30 days:** monthly

### Quote Sitemap Filtering

Quotes sitemap prioritizes engaged content:
- Quotes with `like_count > 0` OR `save_count > 0`
- OR quotes updated within 30 days
- Ordered by like_count descending
- Limited to 1500 quotes

---

## 4. Robots.txt

**File:** `app/robots.js`

### Social Media Crawlers (Full Access)

User agents: `Twitterbot`, `facebookexternalhit`, `LinkedInBot`, `Pinterestbot`
- Full site access including `/api/og/` for OG image generation

### General Crawler Rules

**Allowed:**
- `/`, `/explore`, `/zen`
- `/q/`, `/u/`, `/author/`, `/book/`
- `/authors`, `/books-browse`
- `/api/og/`

**Disallowed:**
- `/api/` (except `/api/og/`)
- `/admin/`, `/dashboard/`, `/profile/`
- `/quotes/`, `/books/`, `/auth/`

---

## 5. Open Graph & Twitter Cards

### Root Configuration

**Open Graph:**
```javascript
openGraph: {
  type: "website",
  locale: "en_US",
  siteName: "Wordcy",
  images: [{
    url: "/og-image.png",
    width: 1200,
    height: 630,
    alt: "Wordcy - Save Your Favorite Book Quotes"
  }]
}
```

**Twitter Cards:**
```javascript
twitter: {
  card: "summary_large_image",
  images: ["/twitter-image.png"]
}
```

### Dynamic OG Images

**Quote Pages:** `/api/og/quote?id=${quoteId}`
- Resolution: 1200x675px
- Multiple template layouts available

### Page-Specific OG Types

| Page Type | OG Type | OG Image |
|-----------|---------|----------|
| Author | profile | Generic `/og-image.png` |
| Book | book | Book thumbnail_url |
| Quote | article | Dynamic `/api/og/quote` |

---

## 6. SEO Components

### Breadcrumbs Component

**File:** `components/seo/breadcrumbs.js`

- Semantic `<nav>` with `aria-label="Breadcrumb"`
- Inline BreadcrumbList JSON-LD schema
- WCAG 2.1 compliant styling

### FAQ Section Component

**File:** `components/seo/faq-section.js`

- Accordion-style layout
- Inline FAQPage JSON-LD schema
- Dark/light mode support

### Breadcrumb Generators

**File:** `lib/seo/breadcrumbs.js`

| Function | Path Structure |
|----------|----------------|
| `getAuthorBreadcrumbs(author)` | Home → Authors → Author Name |
| `getBookBreadcrumbs(book)` | Home → Author → Book Title |
| `getAuthorsIndexBreadcrumbs()` | Home → Authors |
| `getBooksIndexBreadcrumbs()` | Home → Books |
| `getQuoteBreadcrumbs(quote)` | Home → Author → Book → Quote |

---

## 7. URL Structure & Slugs

### Author Slug Generation

**File:** `lib/queries/authors.js`

```javascript
slugifyAuthor(name)
// "García Márquez" → "garcia-marquez"
```

Features:
- Lowercase conversion
- Diacritic removal (é → e, ü → u)
- Non-alphanumeric replaced with hyphens

### Book Slug Generation

**File:** `lib/queries/books.js`

```javascript
slugifyBook(title, author)
// "The Great Gatsby" + "Fitzgerald" → "the-great-gatsby-fitzgerald"
```

Format: `${titleSlug}-${authorLastName}` for disambiguation

### URL Patterns

| Content | URL Pattern | Example |
|---------|-------------|---------|
| Authors Index | `/authors` | `/authors` |
| Author Detail | `/author/{slug}` | `/author/george-orwell` |
| Books Index | `/books-browse` | `/books-browse` |
| Book Detail | `/book/{slug}` | `/book/1984-orwell` |
| Quote Detail | `/q/{id}` | `/q/abc123` |
| User Profile | `/u/{username}` | `/u/johndoe` |

---

## 8. Canonical URLs

All pages implement canonical URLs via `alternates.canonical`:

```javascript
// Author pages
alternates: { canonical: `${BASE_URL}/author/${author.slug}` }

// Book pages
alternates: { canonical: `${BASE_URL}/book/${book.slug}` }

// Quote pages
alternates: { canonical: `${BASE_URL}/q/${id}` }

// Index pages
alternates: { canonical: `${BASE_URL}/authors` }
alternates: { canonical: `${BASE_URL}/books-browse` }
```

---

## 9. Performance Optimizations

### Image Optimization

**File:** `next.config.js`

```javascript
images: {
  formats: ['image/avif', 'image/webp'],
  minimumCacheTTL: 604800, // 7 days
  deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
  imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
}
```

### Remote Image Domains

- `books.google.com` - Book covers
- `googleusercontent.com` - User avatars
- `supabase.co` - Storage
- `amazon.com` - Book covers
- Goodreads image domains
- Unsplash (zen backgrounds)

### Core Web Vitals

**LCP Optimization:**
- `priority={true}` on above-the-fold images
- First 3 images in lists get priority

**CLS Prevention:**
- Always specify `width` and `height`
- React state-based error handling

### Static Assets

| Asset | Size | Dimensions |
|-------|------|------------|
| `og-image.png` | 32KB | 1200x630px |
| `twitter-image.png` | 32KB | 1200x630px |
| `logo.webp` | 38KB | Optimized |

---

## 10. Search Engine Notifications

### Ping Utilities

**File:** `lib/seo/search-engine-ping.js`

| Function | Target | Usage |
|----------|--------|-------|
| `pingGoogle()` | Google Search | Sitemap re-crawl |
| `submitIndexNow(urls)` | Bing, Yandex, DuckDuckGo | URL submission |
| `notifySearchEngines(urls)` | Both | Parallel notification |
| `notifyUrlChange(url)` | IndexNow | Single URL (fire-and-forget) |

### IndexNow Configuration

```javascript
{
  "host": "wordcy.com",
  "key": "${INDEXNOW_KEY}",
  "keyLocation": "https://wordcy.com/${key}.txt",
  "urlList": ["https://wordcy.com/url1", ...]
}
```

Batch size: Up to 10,000 URLs per request

---

## 11. ISR (Incremental Static Regeneration)

### Revalidation Settings

| Content Type | Revalidation | Reason |
|--------------|--------------|--------|
| Author pages | 24 hours | Static content |
| Book pages | 24 hours | Static content |
| Index pages | 24 hours | Aggregated content |
| Quote sitemap | 1 hour | Fast content discovery |
| Profile sitemap | 12 hours | User content |

### Static Params Generation

Author and book pages pre-generate top 50 items at build time:

```javascript
export async function generateStaticParams() {
  const topAuthors = await getTopAuthors(supabase, 50)
  return topAuthors.map((author) => ({ slug: author.slug }))
}
```

---

## 12. Security & Crawler Management

### Crawler-Specific Rules

| Crawler Type | Access Level |
|--------------|--------------|
| Social Media (Twitter, Facebook, LinkedIn, Pinterest) | Full + OG endpoints |
| Search Engines | Public content only |
| Other bots | Standard restrictions |

### CSP Headers

**Production:**
- Strict CSP with allowed domains
- Google APIs, Supabase, Font services
- Form actions limited to same-origin

---

## Summary

| Component | Files | Coverage |
|-----------|-------|----------|
| Metadata | `app/layout.js`, `lib/seo/metadata.js` | Root + 4 page types |
| Schemas | `lib/seo/schemas.js` | 6 schema types + 2 FAQ generators |
| Sitemaps | `app/(main)/sitemap*.js`, `lib/seo/sitemap-utils.js` | 5 sub-sitemaps |
| Robots | `app/robots.js` | Dynamic rule generation |
| OG/Twitter | `app/layout.js`, individual pages | Root + dynamic per-page |
| Components | `components/seo/*.js` | Breadcrumbs, FAQs |
| Breadcrumbs | `lib/seo/breadcrumbs.js` | 5 generators |
| Slugs | `lib/queries/*.js` | Author + book slugs |
| Canonicals | Individual pages | 7 URL types |
| Images | `next.config.js` | AVIF/WebP, 11 domains |
| Search Notifications | `lib/seo/search-engine-ping.js` | Google + IndexNow |
| ISR | Individual pages | 1h, 12h, 24h revalidation |

---

*Last updated: January 2026*
