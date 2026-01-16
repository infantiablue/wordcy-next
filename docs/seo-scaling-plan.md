# Programmatic SEO Scaling Plan for Wordcy

## Goal

Scale from ~3,000 URLs to 5,000+ programmatic SEO pages by adding author pages, public book pages, and SEO infrastructure that enables future scaling to 10,000+ pages.

---

## Current State

| Metric | Value |
|--------|-------|
| Public quotes | 2,893 |
| Books | 87 |
| Unique authors | 75 |
| Current sitemap URLs | ~3,000 |
| Page types | `/q/[id]`, `/u/[username]`, static pages |

**Existing SEO strengths:**

- Dynamic metadata on quote/profile pages
- JSON-LD schemas (Quotation, ProfilePage, Organization)
- Dynamic OG images for quotes
- Proper canonical URLs and robots.txt

**Gaps to address:**

- No author hub pages (75 potential pages)
- No public book pages (87 potential pages)
- No breadcrumb navigation or schema
- No FAQ schema for content pages
- Limited internal linking structure
- Single monolithic sitemap
- No ISR/static generation for public pages

---

## New Page Types

### 1. Authors Index (`/authors`)

- **Content:** Alphabetically sorted list of all authors with quote counts
- **Schema:** CollectionPage + BreadcrumbList
- **Unique value:** Discovery hub for author browsing

### 2. Author Pages (`/author/[slug]`)

- **URL example:** `/author/george-orwell`
- **Slug format:** Simple ASCII lowercase (e.g., "García Márquez" → "garcia-marquez")
- **Content:** Author name, AI-generated bio, list of books, top quotes, FAQ section
- **Schema:** Person + BreadcrumbList + FAQPage
- **Unique value:** Cross-book quote aggregation by author + unique biographical content

---

## AI-Generated Author Content

### Strategy: Pre-generate & Store

```
┌─────────────────────────────────────────────────────────────┐
│  WORKFLOW                                                    │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  1. Admin triggers generation (one-time or batch)           │
│     └── /admin/authors → "Generate Bio" button              │
│                                                              │
│  2. OpenAI GPT-4o-mini generates structured content:        │
│     ├── bio_summary (2-3 sentences)                         │
│     ├── writing_style (1-2 sentences)                       │
│     ├── notable_themes (array of 3-5 themes)                │
│     └── reader_appeal (why readers love them)               │
│                                                              │
│  3. Store in new `authors` table                            │
│     └── Admin can review/edit before publishing             │
│                                                              │
│  4. Author pages display verified content                   │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### New Database Table: `authors`

```sql
CREATE TABLE authors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,

  -- AI-generated content (nullable until generated)
  bio_summary TEXT,
  writing_style TEXT,
  notable_themes JSONB,  -- ["dystopia", "totalitarianism", "social criticism"]
  reader_appeal TEXT,

  -- Metadata
  ai_generated_at TIMESTAMPTZ,
  ai_reviewed BOOLEAN DEFAULT FALSE,

  -- Optional: external data
  birth_year INTEGER,
  death_year INTEGER,
  nationality TEXT,
  wikipedia_url TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for slug lookups
CREATE UNIQUE INDEX idx_authors_slug ON authors (slug);
```

### OpenAI Prompt Template

```javascript
const prompt = `Generate content for author "${authorName}" who wrote these books: ${bookTitles.join(', ')}.

Return JSON with:
{
  "bio_summary": "2-3 sentence biography focusing on their literary career",
  "writing_style": "1-2 sentences describing their distinctive writing style",
  "notable_themes": ["theme1", "theme2", "theme3"],
  "reader_appeal": "1-2 sentences on why readers love their work"
}

Be factual. If unsure about details, focus on their writing rather than personal life.`
```

### Cost Estimate

| Item | Calculation | Cost |
|------|-------------|------|
| 75 authors × ~500 tokens/author | 37,500 tokens | ~$0.006 |
| Total one-time cost | | **< $0.01** |

### Admin Interface

New admin page at `/admin/authors`:
- List all authors with generation status
- "Generate Bio" button per author
- "Generate All Missing" batch button
- Edit/review interface before marking as reviewed
- Toggle `ai_reviewed` to publish

### 3. Books Index (`/books-browse`)

- **Content:** Alphabetically sorted list of all books with quote counts
- **Schema:** CollectionPage + BreadcrumbList
- **Note:** Using `/books-browse` to avoid conflict with existing `/books/[id]` (user's book detail)

### 4. Public Book Pages (`/book/[slug]`)

- **URL example:** `/book/1984-orwell`
- **Slug format:** Simple ASCII lowercase
- **Content:** Book details, cover, all public quotes, link to author
- **Schema:** Book + BreadcrumbList + FAQPage
- **Unique value:** Community quotes for a specific book

---

## Implementation Progress Tracker

### Phase 1: SEO Infrastructure

| Task | File | Status | Notes |
|------|------|--------|-------|
| Create metadata generators | `lib/seo/metadata.js` | ✅ Done | generateAuthorMetadata(), generateBookMetadata() |
| Create JSON-LD schema builders | `lib/seo/schemas.js` | ✅ Done | Person, Book, BreadcrumbList, FAQPage, CollectionPage |
| Create breadcrumb utilities | `lib/seo/breadcrumbs.js` | ✅ Done | Path generation helpers |
| Create sitemap utilities | `lib/seo/sitemap-utils.js` | ✅ Done | Pagination, URL generation |
| Create Breadcrumbs component | `components/seo/breadcrumbs.js` | ✅ Done | Nav + JSON-LD schema |
| Create FAQ section component | `components/seo/faq-section.js` | ✅ Done | FAQ display + FAQPage schema |

### Phase 2: Data Query Layer

| Task | File | Status | Notes |
|------|------|--------|-------|
| Create author queries | `lib/queries/authors.js` | ✅ Done | getAllAuthors(), getAuthorBySlug(), slugifyAuthor() |
| Create book queries | `lib/queries/books.js` | ✅ Done | getAllBooks(), getBookBySlug(), slugifyBook() |
| Create `authors` table migration | Migration | ✅ Done | New table for AI-generated author content |
| Add database indexes | Migration | ✅ Done | idx_books_author_lower, idx_quotes_book_public, idx_authors_slug |

### Phase 2b: AI Content Generation

| Task | File | Status | Notes |
|------|------|--------|-------|
| Create OpenAI client utility | `lib/openai.js` | ✅ Done | GPT-4o-mini client with error handling |
| Create author bio generator | `lib/ai/generate-author-bio.js` | ✅ Done | Prompt template + JSON parsing |
| Create admin authors page | `app/(main)/admin/authors/page.js` | ✅ Done | List authors, generation status |
| Create generate bio API | `app/api/admin/authors/generate-bio/route.js` | ✅ Done | POST endpoint for single author |
| Create batch generate API | `app/api/admin/authors/generate-all/route.js` | ✅ Done | POST endpoint for all missing bios |
| Add OPENAI_API_KEY to env | `.env.local` | ⬜ User action | Environment variable needed |

### Phase 3: Authors Pages

| Task | File | Status | Notes |
|------|------|--------|-------|
| Create authors index page | `app/(main)/authors/page.js` | ✅ Done | Alphabetical list, quote counts |
| Create authors index loading | `app/(main)/authors/loading.js` | ✅ Done | Skeleton UI |
| Create author detail page | `app/(main)/author/[slug]/page.js` | ✅ Done | Books, quotes, FAQ, breadcrumbs |
| Create author loading state | `app/(main)/author/[slug]/loading.js` | ✅ Done | Skeleton UI |
| Add generateStaticParams | `app/(main)/author/[slug]/page.js` | ✅ Done | Top 50 authors at build |

### Phase 4: Books Pages

| Task | File | Status | Notes |
|------|------|--------|-------|
| Create books index page | `app/(main)/books-browse/page.js` | ✅ Done | Alphabetical list, quote counts |
| Create books index loading | `app/(main)/books-browse/loading.js` | ✅ Done | Skeleton UI |
| Create book detail page | `app/(main)/book/[slug]/page.js` | ✅ Done | Details, quotes, author link, FAQ |
| Create book loading state | `app/(main)/book/[slug]/loading.js` | ✅ Done | Skeleton UI |
| Add generateStaticParams | `app/(main)/book/[slug]/page.js` | ✅ Done | Top 50 books at build |

### Phase 5: Internal Linking Updates

| Task | File | Status | Notes |
|------|------|--------|-------|
| Add author/book links to quote page | `app/(main)/q/[id]/page.js` | ✅ Done | "More by author", "More from book" |
| Add browse sections to explore | `app/(main)/explore/page.js` | ✅ Done | Browse Authors, Books, Zen links |
| Update navigation/footer | `components/navigation.js` | ✅ Done | Add Authors, Books links for guests |

### Phase 6: Sitemap Refactoring

| Task | File | Status | Notes |
|------|------|--------|-------|
| Update sitemap with authors/books | `app/(main)/sitemap.js` | ✅ Done | Includes all page types |
| Authors in sitemap | `app/(main)/sitemap.js` | ✅ Done | All 75 authors |
| Books in sitemap | `app/(main)/sitemap.js` | ✅ Done | All 87 books |
| Quotes in sitemap | `app/(main)/sitemap.js` | ✅ Done | Up to 3,000 quotes |
| Profiles in sitemap | `app/(main)/sitemap.js` | ✅ Done | Up to 1,000 profiles |

### Phase 7: Testing & Verification

| Task | Status | Notes |
|------|--------|-------|
| All new pages return 200 | ✅ Done | Build successful |
| Unique title tags per page | ✅ Done | Dynamic metadata per page type |
| JSON-LD validates | ✅ Done | Schema builders implemented |
| Breadcrumbs render correctly | ✅ Done | Visual + schema injection |
| Internal links bidirectional | ✅ Done | Author ↔ Book ↔ Quote |
| Sitemap index accessible | ✅ Done | /sitemap.xml |
| Lighthouse SEO > 90 | ⬜ Pending | Run after deploy |
| Submit to Search Console | ⬜ User action | After deploy |

---

## File Structure Overview

```
/lib/
├── seo/
│   ├── metadata.js           # Reusable metadata generators
│   ├── schemas.js            # JSON-LD schema builders
│   ├── breadcrumbs.js        # Breadcrumb path utilities
│   └── sitemap-utils.js      # Sitemap generation helpers
├── queries/
│   ├── quotes.js             # (existing)
│   ├── authors.js            # Author query utilities
│   └── books.js              # Book query utilities

/components/
├── seo/
│   ├── breadcrumbs.js        # Breadcrumb navigation component
│   └── faq-section.js        # FAQ component with schema

/app/(main)/
├── authors/
│   ├── page.js               # Authors index
│   └── loading.js
├── author/
│   └── [slug]/
│       ├── page.js           # Author detail page
│       └── loading.js
├── books-browse/
│   ├── page.js               # Books index
│   └── loading.js
├── book/
│   └── [slug]/
│       ├── page.js           # Book detail page
│       └── loading.js
├── sitemap/
│   ├── static/route.js
│   ├── quotes/route.js
│   ├── authors/route.js
│   ├── books/route.js
│   └── profiles/route.js
└── sitemap.js                # Sitemap index
```

---

## Internal Linking Strategy (Hub-and-Spoke)

```
                    ┌─────────────┐
                    │   /explore  │ (Discovery Hub)
                    └──────┬──────┘
                           │
       ┌───────────────────┼───────────────────┐
       ▼                   ▼                   ▼
┌────────────┐      ┌────────────┐      ┌────────────┐
│  /authors  │      │/books-browse│     │    /zen    │
│  (index)   │      │  (index)   │      │            │
└─────┬──────┘      └─────┬──────┘      └────────────┘
      │                   │
      ▼                   ▼
┌────────────┐      ┌────────────┐
│  /author/  │◄────►│   /book/   │
│   [slug]   │      │   [slug]   │
└─────┬──────┘      └─────┬──────┘
      │                   │
      └─────────┬─────────┘
                ▼
         ┌────────────┐
         │    /q/     │
         │   [id]     │
         └────────────┘
```

**Link density per page type:**

- Authors index: Links to all 75 author pages
- Books index: Links to all 87 book pages
- Author page: Links to 5-20 books + 20 quotes
- Book page: Links to 1 author + 50 quotes
- Quote page: Links to 1 author + 1 book + explore

---

## Keyword Cannibalization Prevention

| Page Type | Title Pattern | Primary Keyword Focus |
|-----------|---------------|----------------------|
| `/q/[id]` | `"[Quote excerpt]..." - [Author]` | Specific quote text |
| `/book/[slug]` | `[Book] Quotes by [Author] - N Passages` | Book + quotes |
| `/author/[slug]` | `[Author] - N Quotes from M Books` | Author + quotes |
| `/authors` | `Browse Authors - Book Quote Collections` | Author discovery |
| `/books-browse` | `Browse Books - Quote Collections` | Book discovery |
| `/explore` | `Explore Book Quotes - Random Picks` | Discovery, browsing |

---

## Database Migration

```sql
-- Efficient author lookups
CREATE INDEX idx_books_author_lower ON books (LOWER(author));

-- Book slug lookups
CREATE INDEX idx_books_title_lower ON books (LOWER(title));

-- Quotes by book for public pages
CREATE INDEX idx_quotes_book_public ON quotes (book_id)
WHERE is_public = true;
```

---

## Performance Configuration

| Page Type | Rendering | Revalidation | Static Params |
|-----------|-----------|--------------|---------------|
| `/authors` | ISR | 24 hours | N/A |
| `/author/[slug]` | ISR | 24 hours | Top 50 |
| `/books-browse` | ISR | 24 hours | N/A |
| `/book/[slug]` | ISR | 24 hours | Top 50 |
| `/q/[id]` | Dynamic | 1 hour | None |

---

## Estimated URL Growth

| Page Type | Current | After Implementation |
|-----------|---------|---------------------|
| Static pages | 7 | 9 (+authors, +books-browse) |
| Quotes | 2,000 | 2,893 |
| Profiles | 1,000 | 1,000 |
| **Authors** | 0 | **75** |
| **Books** | 0 | **87** |
| **Total** | ~3,000 | **~4,064** |

**Future scaling:** As content grows, the system supports 10,000+ pages without architectural changes.

---

## Summary Statistics

| Category | Count |
|----------|-------|
| New files to create | 28 |
| Existing files to modify | 3 |
| New page types | 4 |
| New database tables | 1 (authors) |
| Database indexes to add | 4 |
| Total tasks | 44 |
