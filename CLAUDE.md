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

- `/app` - Next.js 13+ app directory containing pages and layouts
  - `/admin` - Administrator section
    - `/admin/books-management` - Manage user-saved books
    - `/admin/crawled-content` - Manage crawled quotes from Goodreads
    - `/admin/crawler` - Goodreads quote crawler interface
  - `/auth` - Authentication pages (login, signup, callback)
  - `/dashboard` - Main user dashboard
  - `/books` - Display quotes for each individual book
  - `/explore` - Display quotes from crawled data (from Goodreads) for users to explore and save to their personal collection
  - `/profile` - User's profile and personal settings
  - `/quotes` - Display user's quotes
  - `/u` - User's public profile
- `/app/api/admin` - Admin API routes (protected with verifyAdminAccess)
  - `crawled-quotes` - CRUD for crawled quotes
  - `delete-book` - Delete books (bypasses RLS)
  - `clear-explore` - Clear all crawled quotes
- `/components` - Reusable React components
  - `auth-provider.js` - Authentication context provider
  - `theme-provider.js` - Dark/light mode theme provider
- `/hooks` - React hooks
- `/lib` - Utility functions and API clients
  - `/supabase` - Supabase client configurations
  - `admin.js` - Centralized admin authentication utilities
  - `google-books.js` - Google Books API integration
  - `goodreads-scraper.js` - Goodreads crawler to fetch quotes from books
- `/utils` - Helper functions and constants
- `/public` - Static assets
- `/supabase` - Database schema and migrations

## Key Files

- `middleware.js` - Handles authentication session refresh
- `next.config.js` - Next.js configuration with image domains
- `tailwind.config.js` - Tailwind CSS configuration with dark mode
- `.env.local` - Environment variables (Supabase, Google Books API)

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

## Security Guidelines

- Sanitize user input in database queries (escape `%`, `_`, `\` for ilike patterns)
- Use `verifyAdminAccess()` for all admin API routes
- Never expose `SUPABASE_SERVICE_ROLE_KEY` to client-side code
- Admin pages should check `isAdmin()` before rendering
