# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Wordcy is a web application (with mobile responsive layout) to help user to quikly save favorite quotes from books, and make their own personal collections.

## Project Guideline

- Keep the UI clean and simple, support dark/light mode.
- Prioritize fast loading and processing
- Ensure mobile responsiveness for users on-the-go.

## Development Commands

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run linting

## Architecture

- Use Next.JS with pure javascript.
- Use supabase for database and authentication
- User can use their own Google/X/Instagram account to sign-up/sign-in
- The system should save book covers from Google API (avoid duplication by using ISBN to save costs) to Supabase storage.

## Project Structure

- `/app` - Next.js 13+ app directory containing pages and layouts
  - `/auth` - Authentication pages (login, signup, callback)
  - `/dashboard` - Main user dashboard
- `/components` - Reusable React components
  - `auth-provider.js` - Authentication context provider
  - `theme-provider.js` - Dark/light mode theme provider
- `/lib` - Utility functions and API clients
  - `/supabase` - Supabase client configurations
  - `google-books.js` - Google Books API integration
- `/utils` - Helper functions and constants
- `/public` - Static assets
- `/supabase` - Database schema and migrations

## Key Files

- `middleware.js` - Handles authentication session refresh
- `next.config.js` - Next.js configuration with image domains
- `tailwind.config.js` - Tailwind CSS configuration with dark mode
- `.env.local` - Environment variables (Supabase, Google Books API)
