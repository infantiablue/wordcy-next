# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Wordcy is a web application (with mobile responsive layout) to help user to quikly save favorite quotes from books, and make their own personal collections.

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

## Project Structure

- `/app` - Next.js 13+ app directory with route groups
  - `/(main)` - Main app route group with Navigation
    - `/admin` - Administrator section
      - `/admin/books-management` - Manage user-saved books
      - `/admin/crawled-content` - Manage crawled quotes from Goodreads
      - `/admin/crawler` - Goodreads quote crawler interface
      - `/admin/twitter-posting` - Automated Twitter/X posting management
    - `/auth` - Authentication pages (login, signup, callback)
    - `/dashboard` - Main user dashboard
    - `/books` - Display quotes for each individual book
    - `/explore` - Display quotes with Random Picks and Search tabs
    - `/profile` - User's profile and personal settings
    - `/quotes` - Display user's quotes
    - `/u` - User's public profile
  - `/(zen)` - Zen mode route group (distraction-free layout)
    - `/zen` - Immersive quote reading experience
- `/app/api` - API routes
  - `/admin` - Admin API routes (protected with verifyAdminAccess)
    - `crawled-quotes` - CRUD for crawled quotes
    - `delete-book` - Delete books (bypasses RLS)
    - `clear-explore` - Clear all crawled quotes
    - `twitter-posting` - Twitter posting configuration and control
  - `/quotes/check-duplicates` - Duplicate quote detection API
  - `/zen` - Zen mode API routes
    - `random-quote` - Efficient random quote fetching
    - `unsplash` - Random nature photos for backgrounds
- `/components` - Reusable React components
  - `auth-provider.js` - Authentication context provider
  - `theme-provider.js` - Dark/light mode theme provider
  - `/zen` - Zen mode UI components (ZenBackground, ZenControls, ZenQuoteDisplay, ZenAudioPlayer)
- `/hooks` - React hooks
  - `useClickOutside.js` - Click outside detection for dropdowns
  - `useDashboardData.js` - Dashboard data fetching with shared stats calculation
  - `useFetchUserLikes.js` - Shared liked quotes state across pages
  - `useShareQuote.js` - Quote sharing functionality
  - `useToast.js` - Toast notifications
  - `useUserStats.js` - Lightweight user statistics (books, quotes count)
- `/lib` - Utility functions and API clients
  - `/supabase` - Supabase client configurations
  - `admin.js` - Centralized admin authentication utilities
  - `google-books.js` - Google Books API integration
  - `goodreads-scraper.js` - Goodreads crawler to fetch quotes from books
  - `quote-similarity.js` - Quote similarity/duplicate detection utilities
  - `string-similarity.js` - Text normalization and fuzzy matching
  - `twitter-utils.js` - Twitter posting utilities and tweet composition
  - `utils.js` - Shared utility functions (devError, getBookCoverUrl, etc.)
- `/utils` - Helper functions and constants
- `/public` - Static assets
- `/supabase` - Database schema, migrations, and Edge Functions
  - `/functions/post-random-quote` - Edge Function for automated Twitter posting

## Key Files

- `middleware.js` - Handles authentication session refresh
- `next.config.js` - Next.js configuration with image domains
- `tailwind.config.js` - Tailwind CSS configuration with dark mode
- `.env.local` - Environment variables (Supabase, Google Books API)

## Design System

- `/docs/color-theme-system.md` - Color theme documentation with amber/orange palette, component patterns, and dark mode guidelines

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

## Security Guidelines

- Sanitize user input in database queries (escape `%`, `_`, `\` for ilike patterns)
- Use `verifyAdminAccess()` for all admin API routes
- Never expose `SUPABASE_SERVICE_ROLE_KEY` to client-side code
- Admin pages should check `isAdmin()` before rendering
