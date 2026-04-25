# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Wordcy is a web application (with mobile responsive layout) to help user to quikly save favorite quotes from books, and make their own personal collections.

**Main Tagline:** "Keep the Words That Shape You"

## Project Guideline

- Keep the UI clean and simple, support dark/light mode.
- Prioritize fast loading and processing.
- Ensure mobile responsiveness for users on-the-go.
- Focus on typography to deliver the best reading experience for users.
- Try at best to avoid duplications of books, quotes to deliver a clean and tidy content for users.
- The system should save book covers from Google API (avoid duplication) to Supabase storage.

## Development Commands

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run linting

## Architecture

- Use Next.JS with pure javascript.
- Use supabase for database and authentication.
- Use supabase storage for images uploading.
- User can use their own Google/X/Instagram account to sign-up/sign-in with unique email.

## Browser Automation

Use `agent-browser` for web automation. Run `agent-browser --help` for all commands.

Core workflow:

1. `agent-browser open <url>` - Navigate to page
2. `agent-browser snapshot -i` - Get interactive elements with refs (@e1, @e2)
3. `agent-browser click @e1` / `fill @e2 "text"` - Interact using refs
4. Re-snapshot after page changes

## Project Structure

- `/app` - Next.js 13+ app directory with route groups
  - `/(main)` - Main app route group with Navigation
    - `/admin` - Administrator section
      - `/admin/auth-providers` - Toggle OAuth providers (Google, X)
      - `/admin/authors` - AI-generated author bio management
      - `/admin/books-management` - Manage user-saved books
      - `/admin/crawled-content` - Manage crawled quotes from Goodreads
      - `/admin/crawler` - Goodreads quote crawler interface
      - `/admin/fonts` - Font management for display and share images
      - `/admin/topics` - AI quote categorization into topics/emotions
      - `/admin/twitter-posting` - Automated Twitter/X and Pinterest posting
    - `/auth` - Authentication pages (login, signup, callback)
    - `/author/[slug]` - SEO author pages with AI-generated bios
    - `/authors` - Authors index page (alphabetical listing)
    - `/book/[slug]` - SEO book pages with quotes
    - `/books-browse` - Books index page (browseable catalog)
    - `/books` - Display quotes for each individual book (user's view)
    - `/dashboard` - Main user dashboard
    - `/explore` - Display quotes with Random Picks and Search tabs
    - `/onboarding` - User onboarding flow
      - `/onboarding/username` - Username selection page
    - `/profile` - User's profile and personal settings
    - `/quotes` - Display user's quotes
    - `/u` - User's public profile
  - `/(zen)` - Zen mode route group (distraction-free layout)
    - `/zen` - Immersive quote reading experience
- `/app/api` - API routes
  - `/admin` - Admin API routes (protected with verifyAdminAccess)
    - `ai-settings` - AI model configuration (GET/PUT)
    - `auth-providers` - Toggle OAuth provider settings
    - `authors` - AI author bio generation and management
    - `categorize-quotes` - AI quote categorization batch processing
    - `crawled-quotes` - CRUD for crawled quotes
    - `delete-book` - Delete books (bypasses RLS)
    - `clear-explore` - Clear all crawled quotes
    - `fonts` - Font configuration API
    - `pinterest-auth` - Pinterest OAuth flow
    - `pinterest-posting` - Pinterest pin scheduling and posting
    - `twitter-posting` - Twitter posting configuration and control
  - `/og/pinterest` - Dynamic OG image generation for Pinterest pins
  - `/quotes/check-duplicates` - Duplicate quote detection API
  - `/username` - Username management APIs
    - `check` - Check username availability (authenticated, rate-limited)
    - `set` - Atomic username validation and save (authenticated)
  - `/zen` - Zen mode API routes
    - `random-quote` - Efficient random quote fetching
    - `unsplash` - Random nature photos for backgrounds
- `/components` - Reusable React components
  - `auth-provider.js` - Authentication context provider
  - `auth/social-auth-buttons.js` - Reusable OAuth buttons component
  - `font-select.js` - Font selection dropdown with live preview
  - `seo/breadcrumbs.js` - SEO breadcrumb navigation component
  - `seo/faq-section.js` - FAQ section with JSON-LD schema
  - `theme-provider.js` - Dark/light mode theme provider
  - `/admin` - Admin UI components
    - `ai-settings-card.js` - Shared AI model selector for admin pages
    - `crawler-progress-card.js` - Crawler progress display
  - `/explore` - Explore page components
    - `explore-client.js` - Client-side explore functionality
  - `/skeletons` - Shared loading skeleton components (DRY)
    - `book-cover-skeleton.js` - Reusable book cover loading state
    - `loading-spinner.js` - Full-page and inline loading spinners
    - `quote-skeleton.js` - Reusable quote loading state with list/grid variants
  - `/zen` - Zen mode UI components (ZenBackground, ZenControls, ZenQuoteDisplay, ZenAudioPlayer)
- `/hooks` - React hooks
  - `useAiSettings.js` - AI model configuration state and persistence
  - `useAuthProviders.js` - Fetches enabled OAuth providers from database
  - `useClickOutside.js` - Click outside detection for dropdowns
  - `useDashboardData.js` - Dashboard data fetching with shared stats calculation
  - `useFetchUserLikes.js` - Shared liked quotes state across pages
  - `useShareQuote.js` - Quote sharing functionality
  - `useToast.js` - Toast notifications
  - `useUserStats.js` - Lightweight user statistics (books, quotes count)
- `/lib` - Utility functions and API clients
  - `/ai` - AI content generation
    - `generate-author-bio.js` - OpenAI-powered author bio generation
    - `generate-quote-topics.js` - AI quote categorization into topics/emotions
  - `/constants` - Shared constants
    - `ai-models.js` - AI model definitions and validation
    - `auth.js` - OAuth provider configuration
    - `fonts.js` - Centralized font definitions for display and images
    - `topics.js` - Topic and emotion constants for categorization
    - `username.js` - Username validation rules and reserved words
  - `/emails` - Email templates (React Email)
    - `welcome.jsx` - Welcome email template
    - `styles.js` - Shared email styles
  - `/queries` - Database query utilities with React cache
    - `authors.js` - Author queries (getAllAuthors, getAuthorBySlug, etc.)
    - `books.js` - Book queries (getAllBooks, getBookBySlug, etc.)
    - `config.js` - App configuration queries (AI model, share template)
    - `topics.js` - Topic queries and categorization utilities
  - `/seo` - SEO utilities
    - `breadcrumbs.js` - Breadcrumb generation
    - `metadata.js` - Page metadata generators
    - `schemas.js` - JSON-LD schema generators
    - `sitemap-utils.js` - Sitemap generation utilities
  - `/supabase` - Supabase client configurations
  - `admin.js` - Centralized admin authentication utilities
  - `email.js` - Resend email service (fire-and-forget pattern)
  - `google-books.js` - Google Books API integration
  - `goodreads-scraper.js` - Goodreads crawler to fetch quotes from books
  - `openai.js` - OpenAI API client wrapper
  - `pinterest-utils.js` - Pinterest posting utilities and token management
  - `quote-similarity.js` - Quote similarity/duplicate detection utilities
  - `string-similarity.js` - Text normalization and fuzzy matching
  - `twitter-utils.js` - Twitter posting utilities and tweet composition
  - `utils.js` - Shared utility functions (devError, getBookCoverUrl, etc.)
- `/utils` - Helper functions and constants
- `/public` - Static assets
- `/supabase` - Database schema, migrations, and Edge Functions
  - `/functions/post-random-quote` - Edge Function for automated Twitter posting
  - `/functions/post-pinterest-quote` - Edge Function for automated Pinterest posting

## Key Files

- `middleware.js` - Handles authentication session refresh
- `next.config.js` - Next.js configuration with image domains
- `tailwind.config.js` - Tailwind CSS configuration with dark mode
- `.env.local` - Environment variables (Supabase, Google Books API)

## Design System

- `/docs/color-theme-system.md` - Color theme documentation with amber/orange palette, component patterns, and dark mode guidelines

### Accessible Color Palette (WCAG AA Compliant)

**Amber Colors - Text & Interactive Elements:**

- Light mode text: `text-amber-700` (NOT amber-600)
- Dark mode text: `dark:text-amber-300` (NOT amber-400)
- Light mode hover: `hover:text-amber-800`
- Dark mode hover: `dark:hover:text-amber-200`

**Amber Colors - Backgrounds (Buttons, Cards):**

- Button background: `bg-amber-700` (NOT amber-600)
- Button hover: `hover:bg-amber-800`
- Active/selected states: `bg-amber-700`

**Why these colors:**

- `amber-700` provides 4.5:1 contrast ratio against white backgrounds (WCAG AA compliant)
- `amber-300` provides sufficient contrast against dark backgrounds
- Previous `amber-600` and `amber-400` failed accessibility audits with insufficient contrast

**Gray Colors - Body Text:**

- Light mode text: `text-gray-700` (NOT gray-600 or gray-500)
- Dark mode text: `dark:text-gray-300` (NOT gray-400)
- Ensures readable contrast for body text and descriptions

**Link Accessibility:**

- All text links must include `underline` or `hover:underline` classes
- Links cannot rely solely on color to be distinguishable (WCAG 2.1.1)
- Example: `className="text-amber-700 dark:text-amber-300 hover:underline"`

**Do NOT use:**

- ❌ `text-amber-600` - Fails WCAG contrast requirements
- ❌ `dark:text-amber-400` - Fails WCAG contrast in dark mode
- ❌ `bg-amber-600` for buttons - Use `bg-amber-700` instead
- ❌ `text-gray-600 dark:text-gray-400` - Low contrast for body text
- ❌ `text-gray-500 dark:text-gray-400` - Low contrast for body text
- ❌ Links without underlines - Must have visual indicators beyond color

## Data Architecture

### Unified Quotes Model

All quotes (user-created and crawled) are stored in the unified `quotes` table:

- `source='user'` - User-created quotes
- `source='crawled'` - Quotes imported from Goodreads

User collections are tracked via the `user_saves` table which links users to quotes.

### Duplicate Detection

- Uses PostgreSQL pg_trgm extension for fuzzy text matching
- `find_similar_quotes` RPC function with configurable similarity threshold
- `content_normalized` generated column with GIN index for fast lookups

## Key Features

### Zen Mode (`/zen`)

Immersive, distraction-free quote reading with:

- Auto-play quotes (configurable interval)
- Keyboard shortcuts (Space for audio, F for fullscreen, N/Arrow for next, Esc to exit)
- Multiple background modes (animated gradient, Unsplash photos)
- Ambient audio player
- Quote sources: Explore (public), Personal (saved), All

### Duplicate Quote Detection

When adding new quotes, the system detects similar existing quotes:

- Match types: same_book, same_edition, same_author, other
- Users can save existing quote instead of creating duplicate
- Uses trigram-based fuzzy matching (pg_trgm)

### Automated Twitter/X Posting

- Schedule posts at configurable times via pg_cron
- Admin dashboard for configuration and manual posting
- Tracks posted quotes to prevent duplicates
- Edge Function handles OAuth 1.0a authentication with X API v2

### Automated Pinterest Posting

- OAuth 2.0 authentication with token refresh
- Pin scheduling with configurable hashtags
- Dynamic OG image generation (`/api/og/pinterest`)
- Tracks posted quotes to prevent duplicates
- Edge Function: `/supabase/functions/post-pinterest-quote`

### Programmatic SEO Pages

Author and book pages for improved search visibility:

- `/author/[slug]` - Author pages with AI-generated bios, book lists, top quotes
- `/authors` - Alphabetical author index
- `/book/[slug]` - Book pages with quote collections
- `/books-browse` - Browseable book catalog

**Slug generation:**

```javascript
import { slugifyAuthor } from '@/lib/queries/authors'
import { slugifyBook } from '@/lib/queries/books'

// Author: "García Márquez" → "garcia-marquez"
slugifyAuthor(authorName)

// Book: "The Great Gatsby" by Fitzgerald → "the-great-gatsby-fitzgerald"
slugifyBook(title, author)
```

### AI-Generated Author Content

Admin-triggered generation stored in `authors` table:

- `bio_summary` - 3-5 sentence biography
- `writing_style` - Distinctive writing characteristics
- `notable_themes` - Array of 3-5 themes
- `reader_appeal` - Why readers enjoy their work

```javascript
import { generateAuthorBio } from '@/lib/ai/generate-author-bio'

// Generate bio for author with their book titles
const bio = await generateAuthorBio('George Orwell', ['1984', 'Animal Farm'])
```

### AI Quote Categorization (Topics & Emotions)

Admin-triggered batch categorization of quotes into topics and emotions for programmatic SEO.

**Database columns on `quotes` table:**

- `primary_topic` - Single most relevant topic slug
- `topics` - Array of 1-3 topic slugs (includes primary_topic)
- `emotions` - Array of 1-2 emotion slugs
- `ai_categorized_at` - Timestamp when AI categorized the quote

**Topic constants (`lib/constants/topics.js`):**

```javascript
import {
  VALID_TOPICS,           // 33 topic slugs
  VALID_EMOTIONS,         // 15 emotion slugs
  getTopicDisplayName,    // 'self-discovery' → 'Self-Discovery'
  getEmotionDisplayName,  // 'melancholy' → 'Melancholy'
  validateTopics,         // Filter to only valid topics
  validateEmotions,       // Filter to only valid emotions
} from '@/lib/constants/topics'
```

**Available topics:** love, life, wisdom, success, happiness, friendship, courage, change, hope, time, nature, truth, dreams, faith, motivation, self-discovery, resilience, mindfulness, heartbreak, solitude, family, gratitude, stoicism, freedom, purpose, knowledge, creativity, beauty, books, writing, adventure, work, leadership

**Available emotions:** joy, sorrow, romance, fury, fear, wonder, nostalgia, melancholy, hope, empowerment, inspiration, contemplation, serenity, humor, isolation

**Categorize a single quote:**

```javascript
import { categorizeQuote } from '@/lib/ai/generate-quote-topics'

const result = await categorizeQuote(
  quoteContent,
  bookTitle,
  authorName,
  { model: 'gpt-5-mini' }
)
// Returns: { topics: ['wisdom', 'life'], primary_topic: 'wisdom', emotions: ['contemplation'] }
```

**Topic query utilities (`lib/queries/topics.js`):**

```javascript
import {
  getAllTopics,              // Get all topics with quote counts
  getTopicBySlug,            // Get topic with its quotes
  getTopTopics,              // Get top N topics by quote count
  getUncategorizedQuotesCount, // Count quotes needing categorization
  getUncategorizedQuotes,    // Get batch of uncategorized quotes
  updateQuoteCategorization, // Update quote with AI results
  refreshTopicCounts,        // Refresh topic_count via RPC
} from '@/lib/queries/topics'
```

**Admin UI:** `/admin/topics` - Batch categorization with progress tracking

**Topic pages:** `/topics` - Index of all topics, `/topics/[slug]` - Quotes by topic

## Admin Authentication Pattern

All admin functionality uses centralized utilities from `lib/admin.js`:

```javascript
// Client-side admin check (in pages)
import { isAdmin } from '@/lib/admin'
if (!isAdmin(user.email)) { /* redirect */ }

// Server-side admin verification (in API routes)
import { verifyAdminAccess } from '@/lib/admin'
import { createClient } from '@/lib/supabase/server'

const { authorized, user } = await verifyAdminAccess(createClient)
if (!authorized) { /* return 401 */ }
```

Admin routes should use `createServiceClient()` from `@/lib/supabase/service` for privileged operations that bypass RLS.

## Development Patterns

### Error Logging

Use the `devError` utility function from `lib/utils.js` for client-side error logging. This ensures errors are only logged in development mode, keeping production logs clean.

```javascript
import { devError } from '@/lib/utils'

// Instead of:
console.error('Error message:', error)

// Use:
devError('Error message:', error)
```

The `devError` function only logs when `process.env.NODE_ENV === 'development'`.

**When to use `devError`:**

- Catch blocks in hooks and components
- Error handling in data fetching functions
- Non-critical errors that don't need production visibility

**When NOT to use `devError` (use `console.error` instead):**

- Server-side API routes (server logs are not exposed to users)
- Critical errors that need production monitoring

### Shared Utility Functions

The `lib/utils.js` file contains shared utilities:

```javascript
import { devError, getBookCoverUrl, escapeSqlPattern, getFontClass } from '@/lib/utils'

// Development-only error logging
devError('Error:', error)

// Get book cover with fallback (thumbnail_url → cover_url → null)
const coverUrl = getBookCoverUrl(book)

// Escape special chars for SQL ILIKE patterns
const safePattern = escapeSqlPattern(userInput)

// Map font name to Tailwind class
const fontClass = getFontClass('Merriweather') // → 'font-serif'
```

### Stats Calculation (DRY Pattern)

Use the shared `calculateStatsFromSaves` function for user statistics:

```javascript
import { calculateStatsFromSaves } from '@/hooks/useDashboardData'

// Returns { books: number, quotes: number, publicQuotes: number }
const stats = calculateStatsFromSaves(savesData)
```

This function is used by both `useDashboardData` (full dashboard) and `useUserStats` (lightweight stats only).

### Global Toast Notifications

Use the global toast notification system for user feedback. The `ToastProvider` wraps the app and provides `showSuccess` and `showError` functions via the `useToast` hook.

```javascript
import { useToast } from '@/hooks/useToast'

function MyComponent() {
  const { showSuccess, showError } = useToast()

  const handleSave = async () => {
    try {
      await saveData()
      showSuccess('Settings saved successfully')
    } catch (error) {
      showError('Failed to save settings')
    }
  }
}
```

**API:**

- `showSuccess(message)` - Green toast for success feedback
- `showError(message)` - Red toast for error feedback

**Do NOT use:**

- ❌ `showToast(message, type)` - Old API, not supported
- ❌ `ToastContainer` from useToast - Container is rendered by ToastProvider

**Implementation:**

- `components/toast-provider.js` - Global provider with ToastContainer
- `hooks/useToast.js` - Re-exports useToast from toast-provider
- Auto-dismisses after 5 seconds with smooth animation

### Shared Skeleton Components (DRY Pattern)

Use shared skeleton components for consistent loading states across the application:

```javascript
import { QuoteSkeleton } from '@/components/skeletons/quote-skeleton';
import { BookCoverSkeleton } from '@/components/skeletons/book-cover-skeleton';

// Quote skeleton - list variant (default)
<QuoteSkeleton />

// Quote skeleton - grid variant (for explore/search pages)
<QuoteSkeleton variant='grid' />

// Book cover skeleton
<BookCoverSkeleton />

// Book cover skeleton with custom styling
<BookCoverSkeleton className='shadow-lg' />
```

**Benefits:**

- Eliminates duplicate skeleton code across loading.js files
- Ensures consistent loading states across the app
- Uses proper Tailwind aspect ratio syntax: `aspect-[2/3]`
- Easy to update loading states in one place

**Used in:**

- `app/(main)/dashboard/loading.js` - Quote and book cover skeletons
- `app/(main)/books/loading.js` - Book cover skeletons
- `app/(main)/explore/loading.js` - Quote grid skeletons

### Loading Spinner Component

Use the shared loading spinner for full-page and inline loading states:

```javascript
import { LoadingSpinner, InlineSpinner } from '@/components/skeletons/loading-spinner'

// Full-page loading (used in profile, onboarding, etc.)
<LoadingSpinner message="Loading your profile..." />

// Different sizes: 'sm', 'md', 'lg' (default: 'lg')
<LoadingSpinner size="md" />

// Inline spinner for buttons
<button disabled={loading}>
  {loading && <InlineSpinner size="sm" className="mr-2" />}
  Submit
</button>
```

### Username Validation

Use the centralized username validation for consistent rules:

```javascript
import { validateUsername, USERNAME_MIN_LENGTH, USERNAME_MAX_LENGTH, RESERVED_USERNAMES } from '@/lib/constants/username'

// Validate a username
const result = validateUsername(username)
if (!result.valid) {
  showError(result.error)
  return
}
// Use result.normalized for database (lowercase, trimmed)

// Constants
USERNAME_MIN_LENGTH  // 3
USERNAME_MAX_LENGTH  // 20
RESERVED_USERNAMES   // ['admin', 'api', 'dashboard', ...]
```

**Validation rules:**
- 3-20 characters
- Letters, numbers, and underscores only
- Reserved usernames blocked (routes like 'admin', 'api', 'dashboard')
- Automatically normalized (lowercase, trimmed)

## SEO & Performance Guidelines

### Image Optimization

Always use Next.js `<Image>` component instead of plain `<img>` tags for optimal performance:

```javascript
import Image from 'next/image';

// ✅ Good - Next.js Image with proper attributes
<Image
  src={coverUrl}
  alt={book.title}
  width={96}
  height={144}
  priority={true}  // For above-the-fold images (LCP optimization)
  className="w-24 h-36 object-cover rounded-lg shadow-lg"
  unoptimized={src?.includes('books.google') || src?.includes('googleusercontent')}
/>

// ❌ Bad - Plain img tag (bypasses Next.js optimization)
<img src={coverUrl} alt={book.title} className="w-24 h-36" />
```

**Key attributes:**

- `priority={true}` - Use for above-the-fold images (improves LCP)
- `unoptimized={true}` - Use for external domains that may have issues with optimization
- Always specify `width` and `height` to prevent layout shift (CLS)
- Use `sizes` attribute for responsive images

**Configuration:**

- `next.config.js` has image optimization settings:
  - AVIF/WebP formats enabled (30-50% smaller files)
  - `minimumCacheTTL: 7 days` - balances performance with freshness
  - Responsive `deviceSizes` and `imageSizes` configured

### Core Web Vitals Optimization

**LCP (Largest Contentful Paint) - Target < 2.5s:**

- Use `priority={true}` on hero images and above-the-fold book covers
- First 3 images in lists should have priority loading
- Homepage hero quote preview has priority on book cover

**CLS (Cumulative Layout Shift) - Target < 0.1:**

- Always specify image dimensions (width/height)
- Use proper error state handling instead of DOM manipulation
- Avoid `display: none` pattern in onError handlers
- Use React state for image error handling

**Example - Proper error handling:**

```javascript
function BookCover({ book, priority = false }) {
  const [imageError, setImageError] = useState(false);

  if (!coverUrl || imageError) {
    return <DefaultBookCover title={book.title} author={book.author} />;
  }

  return (
    <Image
      src={coverUrl}
      onError={() => setImageError(true)}  // ✅ Sets state
      priority={priority}
    />
  );
}
```

### Social Media Optimization

- OG images: `public/og-image.png` (1200x630px, 32KB)
- Twitter images: `public/twitter-image.png` (1200x630px, 32KB)
- Logo: `public/logo.webp` (optimized, 38KB)
- All metadata configured in `app/layout.js`

### Sitemap Configuration

Uses sitemap index architecture with separate sitemaps per content type:

- `app/(main)/sitemap.js` - Sitemap index referencing child sitemaps
- `app/(main)/sitemap-static/route.js` - Static pages
- `app/(main)/sitemap-quotes/route.js` - Quote pages
- `app/(main)/sitemap-authors/route.js` - Author pages
- `app/(main)/sitemap-books/route.js` - Book pages
- `app/(main)/sitemap-profiles/route.js` - User profile pages

**Sitemap utilities:**

```javascript
import { createSitemapEntry, generateSitemapXml, STATIC_PAGES } from '@/lib/seo/sitemap-utils'

// Create entry with dynamic change frequency
createSitemapEntry('/author/orwell', {
  lastModified: new Date(),
  priority: 0.7,
  dynamicFrequency: true // Calculates based on content age
})
```

## Security Guidelines

- Sanitize user input in database queries (escape `%`, `_`, `\` for ilike patterns)
- Use `verifyAdminAccess()` for all admin API routes
- Never expose `SUPABASE_SERVICE_ROLE_KEY` to client-side code
- Admin pages should check `isAdmin()` before rendering

## Dynamic Auth Providers

OAuth providers can be toggled via admin UI. Auth pages dynamically render available providers.

```javascript
// Hook for fetching enabled providers
import { useAuthProviders } from '@/hooks/useAuthProviders'

const { providers, loading } = useAuthProviders()
// Returns: { google: true, x: false }

// Reusable auth buttons component
import { SocialAuthButtons } from '@/components/auth/social-auth-buttons'

<SocialAuthButtons
  providers={providers}
  loading={loading}
  onOAuthLogin={handleOAuthLogin}
  loadingProvider={loadingProvider}
/>
```

**Provider configuration:** `lib/constants/auth.js`

## Centralized Font System

Fonts are managed centrally with separate lists for display and image generation:

```javascript
import { DISPLAY_FONTS, IMAGE_FONTS, getFontFamilyCSS, loadGoogleFont } from '@/lib/constants/fonts'

// Get fonts for user profile selector
DISPLAY_FONTS // forDisplay: true

// Get fonts for share image generation
IMAGE_FONTS // forImage: true

// Get CSS font-family with fallbacks
getFontFamilyCSS('Merriweather') // "'Merriweather', Georgia, serif"

// Dynamically load a Google Font
await loadGoogleFont('Playfair Display')
```

**Admin UI:** `/admin/fonts` - Toggle which fonts are enabled for display/image use

## Transactional Emails

Uses Resend with fire-and-forget pattern. Emails never block user flows.

```javascript
import { sendWelcomeEmail } from '@/lib/email'

// Fire-and-forget - don't await
sendWelcomeEmail(user.email, username)
```

**Email templates:** `lib/emails/` - React Email components

## Query Utilities with React Cache

Database queries use React's `cache()` for request deduplication:

```javascript
import { getAllAuthors, getAuthorBySlug, getTopAuthors } from '@/lib/queries/authors'
import { getAllBooks, getBookBySlug, getTopBooks } from '@/lib/queries/books'

// All functions are cached per-request
const authors = await getAllAuthors(supabase)
const author = await getAuthorBySlug(supabase, 'george-orwell')
const topAuthors = await getTopAuthors(supabase, 50)
```

## SEO Metadata Generators

Consistent metadata generation for SEO pages:

```javascript
import { generateAuthorMetadata, generateBookMetadata } from '@/lib/seo/metadata'

// In page component
export async function generateMetadata({ params }) {
  const author = await getAuthorBySlug(supabase, params.slug)
  return generateAuthorMetadata(author)
}
```

## SEO Schema Generators

Centralized JSON-LD schema generation in `lib/seo/schemas.js`:

### Available Schema Functions

```javascript
import {
  generateAuthorSchema,      // Person schema for author pages
  generateBookSchema,        // Book schema for book pages
  generateBreadcrumbSchema,  // BreadcrumbList for navigation
  generateFAQSchema,         // FAQPage for FAQ sections
  generateCollectionSchema,  // CollectionPage for index pages (with ItemList support)
  generateQuotePageSchema,   // WebPage + Quotation for quote detail pages
  getTopItemsForSchema,      // Utility to get top N items for itemListElement
  generateAuthorFAQs,        // Dynamic FAQ content for authors
  generateBookFAQs,          // Dynamic FAQ content for books
} from '@/lib/seo/schemas'
```

### Quote Page Schema (WebPage + Quotation)

Quote detail pages use `generateQuotePageSchema()` which wraps `Quotation` in a `WebPage` for proper semantic structure:

```javascript
// In app/(main)/q/[id]/page.js
import { generateQuotePageSchema } from '@/lib/seo/schemas'

const jsonLd = generateQuotePageSchema(quote, authorSlug, bookSlug)
// Returns WebPage with Quotation as mainEntity, includes author/book URLs
```

### Collection Page Schema with ItemList

Index pages use `generateCollectionSchema()` with optional `items` for rich snippet eligibility:

```javascript
import { generateCollectionSchema, getTopItemsForSchema } from '@/lib/seo/schemas'

// Get top 10 items sorted by quoteCount
const topAuthors = getTopItemsForSchema(authors, {
  nameKey: 'name',
  slugKey: 'slug',
  urlPrefix: '/author/',
})

// Generate CollectionPage with ItemList
const schema = generateCollectionSchema({
  name: 'Authors',
  description: `Browse quotes from ${authors.length} authors`,
  url: `${BASE_URL}/authors`,
  itemCount: authors.length,
  items: topAuthors,      // Optional: adds itemListElement
  itemType: 'Person',     // Schema.org type for items
})
```

### getTopItemsForSchema Utility

DRY utility for extracting top items for schema itemListElement:

```javascript
import { getTopItemsForSchema } from '@/lib/seo/schemas'

// For authors (sorted by quoteCount, returns top 10)
const topAuthors = getTopItemsForSchema(authors, {
  nameKey: 'name',     // Property for item name
  slugKey: 'slug',     // Property for URL slug
  urlPrefix: '/author/',
  sortKey: 'quoteCount', // Default
  limit: 10,             // Default
})

// For books
const topBooks = getTopItemsForSchema(books, {
  nameKey: 'title',
  slugKey: 'slug',
  urlPrefix: '/book/',
})

// Returns: [{ name: 'Author Name', url: 'https://wordcy.com/author/slug' }, ...]
```

### Schema Types Used

| Page Type | Schema Type | Implementation |
|-----------|-------------|----------------|
| Quote detail (`/q/[id]`) | WebPage + Quotation | `generateQuotePageSchema()` |
| Author page (`/author/[slug]`) | Person | `generateAuthorSchema()` |
| Book page (`/book/[slug]`) | Book | `generateBookSchema()` |
| Authors index (`/authors`) | CollectionPage + ItemList | `generateCollectionSchema()` with items |
| Books index (`/books-browse`) | CollectionPage + ItemList | `generateCollectionSchema()` with items |
| FAQ sections | FAQPage | `generateFAQSchema()` |
| Breadcrumbs | BreadcrumbList | `generateBreadcrumbSchema()` |

## OpenAI Integration

### GPT-5 and O-Series Model Compatibility

The OpenAI wrapper (`lib/openai.js`) handles model-specific API differences:

```javascript
import { generateCompletion, parseJSONResponse } from '@/lib/openai'

// Basic usage (uses configured default model)
const response = await generateCompletion(prompt, {
  maxTokens: 1500,
  temperature: 0.7,        // Ignored for GPT-5/o-series
  reasoningEffort: 'medium' // Only used for GPT-5/o-series
})

// Parse JSON response safely
const data = parseJSONResponse(response)
```

**Model-specific handling:**

| Parameter | GPT-4/Legacy | GPT-5/O-series |
|-----------|--------------|----------------|
| Token limit | `max_tokens` | `max_completion_tokens` |
| Creativity | `temperature` | `reasoning_effort` |
| Values | 0.0-2.0 | `'low'`, `'medium'`, `'high'` |

**Reasoning effort guidelines:**

- `'low'` - Simple tasks, cost-effective
- `'medium'` - Balanced accuracy/cost (default)
- `'high'` - Creative or complex tasks (author bios)

**Current usage:**

```javascript
// Quote categorization - medium reasoning (balanced)
await generateCompletion(prompt, {
  maxTokens: 1500,
  reasoningEffort: 'medium',
})

// Author bio generation - high reasoning (creative)
await generateCompletion(prompt, {
  maxTokens: 2000,
  reasoningEffort: 'high',
})
```

### AI Model Configuration

Admins can configure which AI model to use via the admin UI. The model is stored in `app_config.ai_model`.

```javascript
import { getConfiguredAiModel } from '@/lib/queries/config'

// Get configured model (with fallback to default)
const aiModel = await getConfiguredAiModel(supabase)
```

**Admin hook for AI settings:**

```javascript
import { useAiSettings } from '@/hooks/useAiSettings'

const { aiModel, setAiModel, savingModel, fetchAiSettings, saveModel } = useAiSettings()
```

## Admin Components

### AI Settings Card

Shared component for AI model configuration in admin pages:

```javascript
import { AiSettingsCard } from '@/components/admin/ai-settings-card'

<AiSettingsCard
  aiModel={aiModel}
  setAiModel={setAiModel}
  savingModel={savingModel}
  saveModel={saveModel}
  helperText="Context-specific description of what the AI model is used for."
/>
```

**Used in:**

- `app/(main)/admin/authors/page.js` - Author bio generation
- `app/(main)/admin/topics/page.js` - Quote categorization



## Skill routing

When the user's request matches an available skill, invoke it via the Skill tool. The
skill has multi-step workflows, checklists, and quality gates that produce better
results than an ad-hoc answer. When in doubt, invoke the skill. A false positive is
cheaper than a false negative.

Key routing rules:
- Product ideas, "is this worth building", brainstorming → invoke /office-hours
- Strategy, scope, "think bigger", "what should we build" → invoke /plan-ceo-review
- Architecture, "does this design make sense" → invoke /plan-eng-review
- Design system, brand, "how should this look" → invoke /design-consultation
- Design review of a plan → invoke /plan-design-review
- Developer experience of a plan → invoke /plan-devex-review
- "Review everything", full review pipeline → invoke /autoplan
- Bugs, errors, "why is this broken", "wtf", "this doesn't work" → invoke /investigate
- Test the site, find bugs, "does this work" → invoke /qa (or /qa-only for report only)
- Code review, check the diff, "look at my changes" → invoke /review
- Visual polish, design audit, "this looks off" → invoke /design-review
- Developer experience audit, try onboarding → invoke /devex-review
- Ship, deploy, create a PR, "send it" → invoke /ship
- Merge + deploy + verify → invoke /land-and-deploy
- Configure deployment → invoke /setup-deploy
- Post-deploy monitoring → invoke /canary
- Update docs after shipping → invoke /document-release
- Weekly retro, "how'd we do" → invoke /retro
- Second opinion, codex review → invoke /codex
- Safety mode, careful mode, lock it down → invoke /careful or /guard
- Restrict edits to a directory → invoke /freeze or /unfreeze
- Upgrade gstack → invoke /gstack-upgrade
- Save progress, "save my work" → invoke /context-save
- Resume, restore, "where was I" → invoke /context-restore
- Security audit, OWASP, "is this secure" → invoke /cso
- Make a PDF, document, publication → invoke /make-pdf
- Launch real browser for QA → invoke /open-gstack-browser
- Import cookies for authenticated testing → invoke /setup-browser-cookies
- Performance regression, page speed, benchmarks → invoke /benchmark
- Review what gstack has learned → invoke /learn
- Tune question sensitivity → invoke /plan-tune
- Code quality dashboard → invoke /health
